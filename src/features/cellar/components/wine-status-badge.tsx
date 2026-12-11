import { useTranslation } from "react-i18next";
import type { Wine } from "@/features/cellar/api/use-wines";
import { Badge } from "@/ui/badge";

type Props = {
  wine: Wine;
};

export function WineStatusBadge({ wine }: Props) {
  const { t } = useTranslation("cellar");
  return wine.status === "PUBLISHED" ? (
    <Badge>{t("publishedOne")}</Badge>
  ) : (
    <Badge variant="outline">{t("draft")}</Badge>
  );
}
