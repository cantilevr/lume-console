import { MailCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LanguageLinks } from "./language-links";
import { useRequestSignInLink } from "@/features/identity/api/use-request-sign-in-link";
import { isApiFailure, type LumeApiError } from "@/platform/api/failures";
import { failureOf } from "@/platform/errors/failure-of";
import { type Failure, FormAlert } from "@/platform/errors/form-alert";
import { textFor } from "@/platform/i18n/text-for";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Announcement } from "@/ui/announcement";
import { Button } from "@/ui/button";
import { CardPage } from "@/ui/card-page";
import { Field, FieldGroup } from "@/ui/field";

export type Sent = {
  email: string;
  seconds: number;
};

type Props = {
  sent: Sent;
  onOtherEmail: () => void;
};

type Wait = {
  seconds: number;
  round: number;
};

export function CheckEmail({ sent, onOtherEmail }: Props) {
  const { t } = useTranslation("identity");
  const { t: tPlatform } = useTranslation("platform");
  const request = useRequestSignInLink();
  const [wait, setWait] = useState<Wait>({ seconds: sent.seconds, round: 0 });
  const [failure, setFailure] = useState<Failure | null>(null);
  const titleRef = useFocusOnMount();

  async function onSendAgain() {
    setFailure(null);
    try {
      const seconds = await request.run({ email: sent.email });
      setWait(({ round }) => ({ seconds, round: round + 1 }));
    } catch (error) {
      if (!isApiFailure(error)) throw error;
      setFailure(failureOfSending(error));
    }
  }

  function failureOfSending(error: LumeApiError): Failure {
    const refusal = error.fields.find(({ field }) => field === "email");
    if (refusal) return { text: textFor(refusal), reference: null };
    return failureOf(error, { unreachable: t("linkRequestFailed"), bug: tPlatform("consoleBug") });
  }

  return (
    <CardPage
      icon={<MailCheck />}
      title={t("checkTitle")}
      titleRef={titleRef}
      description={t("checkBody", { email: sent.email })}
      smallPrint={<LanguageLinks />}
    >
      <FieldGroup>
        <FormAlert failure={failure} />
        <Field>
          <SendAgain
            key={wait.round}
            seconds={wait.seconds}
            isPending={request.pending}
            onSend={onSendAgain}
          />
          <Button variant="ghost" onClick={onOtherEmail}>
            {t("otherEmail")}
          </Button>
        </Field>
      </FieldGroup>
    </CardPage>
  );
}

type SendAgainProps = {
  seconds: number;
  isPending: boolean;
  onSend: () => void;
};

function SendAgain({ seconds, isPending, onSend }: SendAgainProps) {
  const { t } = useTranslation("identity");
  const secondsLeft = useSecondsLeft(seconds);
  const showsSpinner = useDelayedPending(isPending);
  return (
    <>
      <Button
        variant="outline"
        disabled={secondsLeft > 0}
        isPending={isPending}
        showsSpinner={showsSpinner}
        onClick={onSend}
      >
        {secondsLeft > 0 ? t("sendAgainIn", { count: secondsLeft }) : t("sendAgain")}
      </Button>
      <Announcement message={t("sendAgainIn", { count: seconds })} />
    </>
  );
}

function useSecondsLeft(seconds: number) {
  const [endsAt] = useState(() => Date.now() + seconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(seconds);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const nextTick = endsAt - (secondsLeft - 1) * 1000 - Date.now();
    const timer = setTimeout(() => setSecondsLeft(secondsUntil(endsAt)), nextTick);
    return () => clearTimeout(timer);
  }, [endsAt, secondsLeft]);

  return secondsLeft;
}

function secondsUntil(endsAt: number) {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

function useFocusOnMount() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}
