import { Wine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useWines } from "@/features/cellar/api/use-wines";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { PageMessage } from "@/ui/page-message";

type Props = {
  accountId: string;
};

export function WinesPage({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const wines = useWines(accountId);

  return (
    <Page>
      <PageHeader title={t("wines")} />
      {wines.length === 0 && (
        <PageMessage
          icon={<Wine />}
          title={t("noWinesTitle")}
          description={t("noWinesBodyEarly")}
        />
      )}
    </Page>
  );
}

export function WinesSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton />
    </Page>
  );
}
