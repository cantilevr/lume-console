import { Link } from "@tanstack/react-router";
import { Wine as Bottle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

type Props = {
  accountId: string;
};

export function WineGonePage({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  return (
    <PageMessage
      isPageTitle
      icon={<Bottle />}
      title={t("cellar.wine.not_found")}
      action={
        <Button variant="outline" asChild>
          <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }} search={{}}>
            {t("goToWines")}
          </Link>
        </Button>
      }
    />
  );
}
