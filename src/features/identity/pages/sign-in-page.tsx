import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  heldSignInToken,
  isDeadLink,
  releaseSignInToken,
  useSignIn,
} from "@/features/identity/api/use-sign-in";
import { AskForLink } from "@/features/identity/components/ask-for-link";
import { CheckEmail, type Sent } from "@/features/identity/components/check-email";
import { SignInFailed } from "@/features/identity/components/sign-in-failed";
import { SigningIn } from "@/features/identity/components/signing-in";
import { isApiFailure } from "@/platform/api/failures";
import { referenceOf } from "@/platform/errors/reference-of";
import { Announcement } from "@/ui/announcement";

type Props = {
  isEnded: boolean;
};

type Said = {
  message: string;
  round: number;
};

type Opening =
  { stage: "signing" } | { stage: "dead" } | { stage: "failed"; traceId: string | null } | null;

export function SignInPage({ isEnded }: Props) {
  const { t } = useTranslation("identity");
  const opening = useOpenLink();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [said, setSaid] = useState<Said>({ message: "", round: 0 });
  const hasAsked = email !== "" || sent !== null;

  function announceCountdown(seconds: number) {
    const message = t("sendAgainIn", { count: seconds });
    setSaid(({ round }) => ({ message, round: round + 1 }));
  }

  function onSent(sent: Sent) {
    opening.forget();
    setSent(sent);
    announceCountdown(sent.seconds);
  }

  function onOtherEmail(sent: Sent) {
    setEmail(sent.email);
    setSent(null);
  }

  if (opening.state?.stage === "signing") return <SigningIn />;
  if (opening.state?.stage === "failed")
    return <SignInFailed traceId={opening.state.traceId} onTryAgain={opening.tryAgain} />;

  return (
    <>
      <Announcement message={said.message} round={said.round} />
      {sent ? (
        <CheckEmail
          sent={sent}
          onSentAgain={announceCountdown}
          onOtherEmail={() => onOtherEmail(sent)}
        />
      ) : (
        <AskForLink
          email={email}
          isDead={opening.state?.stage === "dead"}
          isEnded={isEnded && !hasAsked}
          focusesEmail={email !== ""}
          onSent={onSent}
        />
      )}
    </>
  );
}

function useOpenLink() {
  const signIn = useSignIn();
  const navigate = useNavigate();
  const [token] = useState(heldSignInToken);
  const [state, setState] = useState<Opening>(token ? { stage: "signing" } : null);
  const hasSent = useRef(false);

  async function open(token: string) {
    setState({ stage: "signing" });
    try {
      await signIn.run(token);
      await navigate({ to: "/" });
    } catch (error) {
      if (!isApiFailure(error)) throw error;
      setState(
        isDeadLink(error) ? { stage: "dead" } : { stage: "failed", traceId: referenceOf(error) },
      );
    }
  }

  useEffect(() => {
    if (!token || hasSent.current) return;
    hasSent.current = true;
    releaseSignInToken();
    void open(token);
  });

  return {
    state,
    tryAgain: () => token && void open(token),
    forget: () => setState(null),
  };
}
