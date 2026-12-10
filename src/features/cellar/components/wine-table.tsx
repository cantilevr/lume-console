import { useTranslation } from "react-i18next";
import { wineName } from "./wine-name";
import { winePrice } from "./wine-price";
import { WineThumbnail } from "./wine-thumbnail";
import { useAccount } from "@/features/account";
import type { Wine } from "@/features/cellar/api/use-wines";
import type { Language } from "@/platform/i18n/language";
import { Badge } from "@/ui/badge";
import { type Column, DataTable } from "@/ui/data-table";

type Props = {
  accountId: string;
  wines: Wine[];
};

export function WineTable({ accountId, wines }: Props) {
  const { t, i18n } = useTranslation("cellar");
  const account = useAccount(accountId);
  const language = i18n.resolvedLanguage as Language;
  const nameOf = (wine: Wine) => wineName(wine, account.languages, language);

  const columns: Column<Wine>[] = [
    {
      key: "name",
      header: t("name"),
      cell: (wine) => nameOf(wine) ?? t("noName"),
      isPlaceholder: (wine) => nameOf(wine) === null,
    },
    { key: "producer", header: t("producer"), cell: (wine) => wine.producer },
    { key: "region", header: t("region"), cell: (wine) => wine.region },
    { key: "vintage", header: t("vintage"), cell: (wine) => wine.vintage ?? t("noVintage") },
    { key: "status", header: t("status"), cell: (wine) => <WineStatusBadge wine={wine} /> },
    {
      key: "price",
      header: t("price"),
      cell: (wine) => winePrice(wine, language, t),
      align: "end",
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={wines}
      rowKey={(wine) => wine.id}
      media={(wine) => <WineThumbnail wine={wine} />}
    />
  );
}

type StatusProps = {
  wine: Wine;
};

function WineStatusBadge({ wine }: StatusProps) {
  const { t } = useTranslation("cellar");
  return wine.status === "PUBLISHED" ? (
    <Badge>{t("publishedOne")}</Badge>
  ) : (
    <Badge variant="outline">{t("draft")}</Badge>
  );
}
