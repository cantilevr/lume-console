import { MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AcceptTerms } from "./accept-terms";
import { LanguageLinks } from "./language-links";
import { useRequestSignInLink } from "@/features/identity/api/use-request-sign-in-link";
import { isApiFailure } from "@/platform/api/failures";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { failureOf } from "@/platform/errors/failure-of";
import { type Failure, FormAlert } from "@/platform/errors/form-alert";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { CardPage } from "@/ui/card-page";
import { Field, FieldGroup } from "@/ui/field";

export type Sent = {
  email: string;
  seconds: number;
};

type Props = {
  sent: Sent;
  authorizationId: string | undefined;
  onSentAgain: (seconds: number) => void;
  onOtherEmail: () => void;
};

export function CheckEmail({ sent, authorizationId, onSentAgain, onOtherEmail }: Props) {
  const { t } = useTranslation("identity");
  const { t: tPlatform } = useTranslation("platform");
  const request = useRequestSignInLink();
  const countdown = useCountdown(sent.seconds);
  const [failure, setFailure] = useState<Failure | null>(null);
  const showsSpinner = useDelayedPending(request.pending);
  const titleRef = useFocusOnMount<HTMLHeadingElement>();

  async function onSendAgain() {
    setFailure(null);
    try {
      const seconds = await request.run({ email: sent.email, authorization: authorizationId });
      countdown.restart(seconds);
      onSentAgain(seconds);
    } catch (error) {
      if (!isApiFailure(error)) throw error;
      const sentences = {
        unreachable: t("linkRequestFailed"),
        bug: tPlatform("consoleBug"),
        fields: ["email"],
      };
      setFailure(failureOf(error, sentences));
    }
  }

  return (
    <CardPage
      icon={<MailCheck />}
      title={t("checkTitle")}
      titleRef={titleRef}
      description={t("checkBody", { email: sent.email })}
      finePrint={<AcceptTerms />}
      smallPrint={<LanguageLinks />}
    >
      <FieldGroup>
        <FormAlert failure={failure} />
        <Field>
          <Button
            variant="outline"
            disabled={countdown.secondsLeft > 0}
            isPending={request.pending}
            showsSpinner={showsSpinner}
            onClick={onSendAgain}
          >
            {countdown.secondsLeft > 0
              ? t("sendAgainIn", { count: countdown.secondsLeft })
              : t("sendAgain")}
          </Button>
          <Button variant="ghost" onClick={onOtherEmail}>
            {t("otherEmail")}
          </Button>
        </Field>
      </FieldGroup>
    </CardPage>
  );
}

type Clock = {
  endsAt: number;
  now: number;
};

function useCountdown(seconds: number) {
  const [clock, setClock] = useState(() => startClock(seconds));
  const secondsLeft = Math.max(0, Math.ceil((clock.endsAt - clock.now) / 1000));

  useEffect(() => {
    if (secondsLeft === 0) return;
    const tick = () => setClock(({ endsAt }) => ({ endsAt, now: Date.now() }));
    const timer = setTimeout(tick, msToNextSecond(clock));
    return () => clearTimeout(timer);
  }, [clock, secondsLeft]);

  return { secondsLeft, restart: (seconds: number) => setClock(startClock(seconds)) };
}

function startClock(seconds: number): Clock {
  const now = Date.now();
  return { endsAt: now + seconds * 1000, now };
}

function msToNextSecond({ endsAt, now }: Clock) {
  return (endsAt - now) % 1000 || 1000;
}
