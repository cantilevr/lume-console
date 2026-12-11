import { Link } from "@tanstack/react-router";
import { Wine as Bottle } from "lucide-react";
import type { DefaultValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  changeWineSchema,
  useChangeWine,
  type WineChange,
} from "@/features/cellar/api/use-change-wine";
import { isWineGone, useReloadWine, useWine, useWineTitle } from "@/features/cellar/api/use-wine";
import type { Wine } from "@/features/cellar/api/use-wines";
import { WineForm } from "@/features/cellar/components/wine-form";
import { WineStatusBadge } from "@/features/cellar/components/wine-status-badge";
import { WineThumbnail } from "@/features/cellar/components/wine-thumbnail";
import { duplicateOffers } from "@/platform/forms/formats-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { Button } from "@/ui/button";
import { FormSkeleton } from "@/ui/form-skeleton";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { PageMessage } from "@/ui/page-message";
import { Separator } from "@/ui/separator";

type Props = {
  accountId: string;
  wineId: string;
};

export function WinePage({ accountId, wineId }: Props) {
  const wine = useWine(accountId, wineId);
  const title = useWineTitle(accountId, wineId);
  const change = useChangeWine(accountId, wineId);
  const reload = useReloadWine(accountId, wineId);
  const form = useLumeForm({
    schema: changeWineSchema,
    defaults: valuesOf(wine),
    action: change,
    checks: (values) => duplicateOffers(values.offers, "offers"),
    edits: {
      valuesOf,
      loadLatest: async () => valuesOf(await reload()),
      sends: "whole",
    },
  });

  if (isWineGone(change.error)) return <WineGone accountId={accountId} />;
  return (
    <Page>
      <PageHeader
        title={title}
        image={<WineThumbnail wine={wine} size="xl" />}
        badge={<WineStatusBadge wine={wine} />}
      />
      <Separator />
      <WineForm accountId={accountId} form={form} />
    </Page>
  );
}

export function WineSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton hasImage hasDescription />
      <FormSkeleton fields={8} />
    </Page>
  );
}

type GoneProps = {
  accountId: string;
};

export function WineGone({ accountId }: GoneProps) {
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

function valuesOf(wine: Wine): DefaultValues<WineChange> {
  return {
    producer: wine.producer,
    name: wine.name,
    region: wine.region,
    grapes: wine.grapes,
    vintage: wine.vintage,
    alcohol: wine.alcohol,
    notes: wine.notes,
    offers: wine.offers.map(({ id, volumeMl, units, price, label }) => ({
      id,
      volumeMl,
      units,
      price,
      label,
    })),
    version: wine.version,
  };
}
