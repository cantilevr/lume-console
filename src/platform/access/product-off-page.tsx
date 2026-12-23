import type { AccountProduct } from "@cantilevr/lume-api-client";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { PackageX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { accountQuery } from "./account-query";
import { useAccess } from "./use-access";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

type Props = {
  product: AccountProduct;
};

export function ProductOffPage({ product }: Props) {
  const { t } = useTranslation("platform");
  const { can } = useAccess();
  const { accountId = "" } = useParams({ strict: false });
  const { data: account } = useQuery({ ...accountQuery(accountId), enabled: accountId !== "" });

  const name = t(product);
  const body = t("productOffBody", { product: name, account: account?.name ?? "" });
  const isOwner = can("account:details:change");

  return (
    <PageMessage
      isPageTitle
      icon={<PackageX />}
      title={t("productOffTitle", { product: name })}
      description={isOwner ? `${body} ${t("productOffOwner")}` : body}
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
