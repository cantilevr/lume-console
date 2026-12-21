import { useRouter } from "@tanstack/react-router";
import { Clock, ShieldAlert, TriangleAlert, UserX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useConnectableAccounts } from "@/features/account/api/use-connectable-accounts";
import { ConnectAsk } from "@/features/account/components/connect-ask";
import { ConnectMessage } from "@/features/account/components/connect-message";
import type { ConnectRequest } from "@/features/account/model/connect";
import { LanguageLinks, useAuthorization, YourLanguageLinks } from "@/features/identity";
import type { LumeApiError } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { textFor } from "@/platform/i18n/text-for";
import { Button } from "@/ui/button";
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

type FailedProps = {
  error: LumeApiError;
};

export function ConnectFailed({ error }: FailedProps) {
  const { t } = useTranslation("platform");
  const router = useRouter();
  const traceId = referenceOf(error);
  return (
    <ConnectMessage
      icon={<TriangleAlert />}
      title={t("pageFailed")}
      description={textFor(error)}
      languageLinks={null}
      footer={<Button onClick={() => void router.invalidate()}>{t("tryAgain")}</Button>}
    >
      {traceId && <Reference traceId={traceId} />}
    </ConnectMessage>
  );
}

export function ConnectLoading() {
  return <CardPage isPending smallPrint={<LanguageLinks />} />;
}

function PendingRequest({ authorizationId }: { authorizationId: string }) {
  const { t } = useTranslation("account");
  const authorization = useAuthorization(authorizationId);
  const { accounts, startsOn } = useConnectableAccounts();

  if (!startsOn) {
    return (
      <ConnectMessage
        icon={<UserX />}
        title={t("connectNoAccountTitle")}
        description={t("connectNoAccountBody")}
        languageLinks={<YourLanguageLinks />}
        footer={<Button variant="outline">{t("cancel")}</Button>}
      />
    );
  }
  return <ConnectAsk authorization={authorization} accounts={accounts} startsOn={startsOn} />;
}
