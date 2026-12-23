import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { accountQuery } from "./account-query";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

export function NoAccessPage() {
  const { t } = useTranslation("platform");
  const { accountId = "" } = useParams({ strict: false });
  const { data: account } = useQuery({ ...accountQuery(accountId), enabled: accountId !== "" });

  return (
    <PageMessage
      isPageTitle
      icon={<Lock />}
      title={t("noAccessTitle")}
      description={t("noAccessBody", { account: account?.name ?? "" })}
      action={
        <Button variant="outline" asChild>
          <Link to="/accounts/$accountId" params={{ accountId }}>
            {t("goToHome")}
          </Link>
        </Button>
      }
    />
  );
}
