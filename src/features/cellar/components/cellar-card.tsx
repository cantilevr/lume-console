import { Link } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { Wine as Bottle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SharedLinkLine } from "./shared-link-line";
import { useWineCounts } from "@/features/cellar/api/use-wine-counts";
import type { WineCounts } from "@/features/cellar/model/wine";
import { useAccess } from "@/platform/access/use-access";
import { ModuleCard } from "@/ui/module-card";

type Props = {
  accountId: string;
};

export function CellarCard({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const counts = useWineCounts(accountId);
  const { can } = useAccess();
  const offersToAdd = hasNoWines(counts) && can("cellar:wines:add");

  return (
    <ModuleCard
      icon={<Bottle />}
      name={t("cellar", { ns: "platform" })}
      figures={figuresOf(counts, t)}
      line={<SharedLinkLine accountId={accountId} />}
      link={
        <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }}>
          {t("openCellar")}
        </Link>
      }
      action={
        offersToAdd && (
          <Link to="/accounts/$accountId/cellar/wines/new" params={{ accountId }}>
            {t("addWine")}
          </Link>
        )
      }
    />
  );
}

function hasNoWines(counts: WineCounts) {
  return counts.status === "loaded" && counts.published + counts.drafts === 0;
}

function figuresOf(counts: WineCounts, t: TFunction<"cellar">) {
  switch (counts.status) {
    case "loading":
      return undefined;
    case "failed":
      return t("countsFailed");
    case "loaded":
      return hasNoWines(counts)
        ? t("noWinesShort")
        : t("cellarCounts", {
            published: t("publishedCount", { count: counts.published }),
            drafts: t("draftCount", { count: counts.drafts }),
          });
    default:
      return counts satisfies never;
  }
}
