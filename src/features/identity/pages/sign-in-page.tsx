import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AskForLink } from "@/features/identity/components/ask-for-link";
import { CheckEmail, type Sent } from "@/features/identity/components/check-email";
import { Announcement } from "@/ui/announcement";

type Props = {
  isEnded: boolean;
};

type Said = {
  message: string;
  round: number;
};

export function SignInPage({ isEnded }: Props) {
  const { t } = useTranslation("identity");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [said, setSaid] = useState<Said>({ message: "", round: 0 });
  const hasAsked = email !== "";

  function announceCountdown(seconds: number) {
    const message = t("sendAgainIn", { count: seconds });
    setSaid(({ round }) => ({ message, round: round + 1 }));
  }

  function onSent(sent: Sent) {
    setSent(sent);
    announceCountdown(sent.seconds);
  }

  function onOtherEmail(sent: Sent) {
    setEmail(sent.email);
    setSent(null);
  }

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
          isEnded={isEnded && !hasAsked}
          focusesEmail={hasAsked}
          onSent={onSent}
        />
      )}
    </>
  );
}
