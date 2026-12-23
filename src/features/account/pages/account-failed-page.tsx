import { ServerCrash } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OutsideShellPage } from "@/features/account/components/outside-shell-page";
import type { LumeApiError } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

type Props = {
  error: LumeApiError;
  onTryAgain: () => void;
};

export function AccountFailedPage({ error, onTryAgain }: Props) {
  const { t } = useTranslation("platform");
  const traceId = referenceOf(error);

  return (
    <OutsideShellPage>
      <PageMessage
        isPageTitle
        icon={<ServerCrash />}
        title={t("accountFailedTitle")}
        description={t("checkConnection")}
        action={<Button onClick={onTryAgain}>{t("tryAgain")}</Button>}
        footer={traceId && <Reference traceId={traceId} />}
      />
    </OutsideShellPage>
  );
}
