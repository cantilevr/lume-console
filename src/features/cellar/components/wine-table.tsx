import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { winePrice } from "./wine-price";
import { WineStatusBadge } from "./wine-status-badge";
import { WineThumbnail } from "./wine-thumbnail";
import { useAccount } from "@/features/account";
import type { Wine } from "@/features/cellar/model/wine";
import { wineName } from "@/features/cellar/model/wine-name";
import type { Language } from "@/platform/i18n/language";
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
      rowLink={(wine) => (
        <Link
          to="/accounts/$accountId/cellar/wines/$wineId"
          params={{ accountId, wineId: wine.id }}
        />
      )}
    />
  );
}
