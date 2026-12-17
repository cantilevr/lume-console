import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account/api/use-account";
import { AccountLogo } from "@/features/account/components/account-logo";
import { AccountSummary } from "@/features/account/components/account-summary";
import type { HomeModule } from "@/features/account/model/home-module";
import { useAccess } from "@/platform/access/use-access";
import { Button } from "@/ui/button";
import { DescriptionListSkeleton } from "@/ui/description-list";
import { ModuleCardSkeleton } from "@/ui/module-card";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";

type Props = {
  accountId: string;
  modules: HomeModule[];
};

export function HomePage({ accountId, modules }: Props) {
  const { t } = useTranslation("account");
  const account = useAccount(accountId);
  const { can } = useAccess();
  const yours = useYourModules(modules);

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
      {yours.map(({ product, card: Card }) => (
        <Card key={product} accountId={accountId} />
      ))}
    </Page>
  );
}

type SkeletonProps = {
  modules: HomeModule[];
};

export function HomeSkeleton({ modules }: SkeletonProps) {
  const yours = useYourModules(modules);

  return (
    <Page>
      <PageHeaderSkeleton hasImage />
      <DescriptionListSkeleton rows={2} />
      {yours.map(({ product }) => (
        <ModuleCardSkeleton key={product} />
      ))}
    </Page>
  );
}

function useYourModules(modules: HomeModule[]) {
  const { hasModule } = useAccess();
  return modules.filter((module) => hasModule(module.product));
}
