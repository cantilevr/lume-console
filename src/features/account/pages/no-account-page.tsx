import { UserX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OutsideShellPage } from "@/features/account/components/outside-shell-page";
import { PageMessage } from "@/ui/page-message";

export function NoAccountPage() {
  const { t } = useTranslation("account");
  return (
    <OutsideShellPage>
      <PageMessage
        isPageTitle
        icon={<UserX />}
        title={t("noAccountTitle")}
        description={t("noAccountBody")}
      />
    </OutsideShellPage>
  );
}
