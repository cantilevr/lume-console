import { Clock, ShieldAlert, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useConnectableAccounts } from "@/features/account/api/use-connectable-accounts";
import {
  type ConnectAnswer,
  ConnectAnswerButton,
} from "@/features/account/components/connect-answer-button";
import { ConnectAsk } from "@/features/account/components/connect-ask";
import { ConnectMessage } from "@/features/account/components/connect-message";
import type { ConnectRequest } from "@/features/account/model/connect";
import {
  isGoneAuthorization,
  LanguageLinks,
  useAllowAuthorization,
  useAuthorization,
  useDenyAuthorization,
  YourLanguageLinks,
} from "@/features/identity";
import { isApiFailure } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { type Failure, FormAlert } from "@/platform/errors/form-alert";
import { referenceOf } from "@/platform/errors/reference-of";
import { CardPage } from "@/ui/card-page";

type Props = {
  request: ConnectRequest;
};

export function ConnectPage({ request }: Props) {
  const { t } = useTranslation("account");

  switch (request.kind) {
    case "invalid":
      return (
        <ConnectMessage
          icon={<ShieldAlert />}
          title={t("connectInvalidTitle")}
          description={t("connectInvalidBody")}
          languageLinks={<LanguageLinks />}
        />
      );
    case "gone":
      return <ConnectGone />;
    case "pending":
      return <PendingRequest authorizationId={request.authorizationId} />;
    default:
      return request satisfies never;
  }
}

type GoneProps = {
  isSignedIn?: boolean;
};

export function ConnectGone({ isSignedIn = false }: GoneProps) {
  const { t } = useTranslation("account");
  return (
    <ConnectMessage
      icon={<Clock />}
      title={t("connectGoneTitle")}
      description={t("connectGoneBody")}
      languageLinks={isSignedIn ? <YourLanguageLinks /> : <LanguageLinks />}
    />
  );
}

export function ConnectLoading() {
  return <CardPage isPending smallPrint={<LanguageLinks />} />;
}

function PendingRequest({ authorizationId }: { authorizationId: string }) {
  const { t } = useTranslation("account");
  const authorization = useAuthorization(authorizationId);
  const { accounts, startsOn } = useConnectableAccounts();
  const answer = useConnectAnswer(authorizationId);

  if (answer.isGone) return <ConnectGone isSignedIn />;
  if (!startsOn) {
    return (
      <ConnectMessage
        icon={<UserX />}
        title={t("connectNoAccountTitle")}
        description={t("connectNoAccountBody")}
        languageLinks={<YourLanguageLinks />}
        footer={
          <ConnectAnswerButton
            answer="cancel"
            sending={answer.sending}
            variant="outline"
            onClick={answer.cancel}
          >
            {t("cancel")}
          </ConnectAnswerButton>
        }
      >
        {answer.failure ? <FormAlert failure={answer.failure} /> : undefined}
      </ConnectMessage>
    );
  }

  return (
    <ConnectAsk
      authorization={authorization}
      accounts={accounts}
      startsOn={startsOn}
      sending={answer.sending}
      failure={answer.failure}
      onAllow={answer.allow}
      onCancel={answer.cancel}
    />
  );
}

function useConnectAnswer(authorizationId: string) {
  const { t } = useTranslation("account");
  const allow = useAllowAuthorization(authorizationId);
  const deny = useDenyAuthorization(authorizationId);
  const [sending, setSending] = useState<ConnectAnswer | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [isGone, setIsGone] = useState(false);

  useEffect(() => {
    if (sending === null) return;

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsGone(true);
    };

    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [sending]);

  async function send(answer: ConnectAnswer, run: () => Promise<void>) {
    setSending(answer);
    setFailure(null);
    try {
      await run();
    } catch (error) {
      if (!isApiFailure(error)) throw error;
      if (isSignedOut(error)) return;
      setSending(null);
      if (isGoneAuthorization(error)) setIsGone(true);
      else setFailure({ text: t("connectFailed"), reference: referenceOf(error) });
    }
  }

  return {
    sending,
    failure,
    isGone,
    allow: (accountId: string) => void send("allow", () => allow.run(accountId)),
    cancel: () => void send("cancel", deny.run),
  };
}
