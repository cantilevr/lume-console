import { Link } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { Wine as Bottle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useWineCounts, type WineCounts } from "@/features/cellar/api/use-wine-counts";
import { ModuleCard } from "@/ui/module-card";

type Props = {
  accountId: string;
};

export function CellarCard({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const counts = useWineCounts(accountId);

  return (
    <ModuleCard
      icon={<Bottle />}
      name={t("cellar", { ns: "platform" })}
      figures={figuresOf(counts, t)}
      link={
        <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }}>
          {t("openCellar")}
        </Link>
      }
    />
  );
}

function figuresOf(counts: WineCounts, t: TFunction<"cellar">) {
  switch (counts.status) {
    case "loading":
      return undefined;
    case "failed":
      return t("countsFailed");
    case "loaded":
      return counts.published + counts.drafts === 0
        ? t("noWinesShort")
        : t("cellarCounts", {
            published: t("publishedCount", { count: counts.published }),
            drafts: t("draftCount", { count: counts.drafts }),
          });
    default:
      return counts satisfies never;
  }
}
