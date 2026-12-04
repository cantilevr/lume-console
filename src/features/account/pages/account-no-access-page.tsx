import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OutsideShellPage } from "@/features/account/components/outside-shell-page";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

export function AccountNoAccessPage() {
  const { t } = useTranslation("platform");
  return (
    <OutsideShellPage>
      <PageMessage
        isPageTitle
        icon={<Lock />}
        title={t("accountNoAccessTitle")}
        description={t("accountNoAccessBody")}
        action={
          <Button variant="outline" asChild>
            <Link to="/">{t("goToAccounts")}</Link>
          </Button>
        }
      />
    </OutsideShellPage>
  );
}
