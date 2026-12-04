import { Link, useParams } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account/api/use-account";
import { AccountLogo } from "@/features/account/components/account-logo";
import { AccountSummary } from "@/features/account/components/account-summary";
import { useAccess } from "@/platform/access/use-access";
import { Button } from "@/ui/button";
import { DescriptionListSkeleton } from "@/ui/description-list";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";

export function HomePage() {
  const { t } = useTranslation("account");
  const { accountId } = useParams({ from: "/_signedIn/accounts/$accountId/" });
  const account = useAccount(accountId);
  const { can } = useAccess();

  return (
    <Page>
      <PageHeader
        image={<AccountLogo account={account} size="xl" />}
        title={account.name}
        actions={
          can("account:details:change") && (
            <Button variant="outline" asChild>
              <Link to="/accounts/$accountId/settings/details" params={{ accountId }}>
                <Pencil data-icon="inline-start" />
                {t("editDetails")}
              </Link>
            </Button>
          )
        }
      />
      <AccountSummary accountId={accountId} />
    </Page>
  );
}

export function HomeSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton hasImage />
      <DescriptionListSkeleton rows={2} />
    </Page>
  );
}
