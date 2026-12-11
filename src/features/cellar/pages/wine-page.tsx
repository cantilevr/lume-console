import { Ellipsis, Trash2 } from "lucide-react";
import { useState } from "react";
import type { DefaultValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { WineGonePage } from "./wine-gone-page";
import { useAccount } from "@/features/account";
import {
  changeWineMaxima,
  changeWineSchema,
  useChangeWine,
  type WineChange,
} from "@/features/cellar/api/use-change-wine";
import { useRemoveWine } from "@/features/cellar/api/use-remove-wine";
import { isWineGone, useReloadWine, useWine } from "@/features/cellar/api/use-wine";
import type { Wine } from "@/features/cellar/api/use-wines";
import { SheetField } from "@/features/cellar/components/sheet-field";
import { WineDetails } from "@/features/cellar/components/wine-details";
import { WineForm } from "@/features/cellar/components/wine-form";
import { wineTitle } from "@/features/cellar/components/wine-name";
import { WineStatusBadge } from "@/features/cellar/components/wine-status-badge";
import { WineThumbnail } from "@/features/cellar/components/wine-thumbnail";
import { useAccess } from "@/platform/access/use-access";
import { isAccessChanged } from "@/platform/api/access-changed";
import { isApiFailure } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { duplicateOffers } from "@/platform/forms/formats-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { FormSkeleton } from "@/ui/form-skeleton";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { Separator } from "@/ui/separator";

type Props = {
  accountId: string;
  wineId: string;
};

export function WinePage({ accountId, wineId }: Props) {
  const { t, i18n } = useTranslation("cellar");
  const { can } = useAccess();
  const { languages } = useAccount(accountId);
  const { wine, isGone } = useWine(accountId, wineId);

  if (isGone) return <WineGonePage accountId={accountId} />;
  const title = wineTitle(wine, languages, i18n.resolvedLanguage as Language) ?? t("wine");
  return (
    <Page>
      <PageHeader
        title={title}
        image={<WineThumbnail wine={wine} size="xl" />}
        badge={<WineStatusBadge wine={wine} />}
        actions={can("cellar:wines:remove") && <WineMenu accountId={accountId} wine={wine} />}
      />
      {can("cellar:wines:change") ? (
        <>
          <Separator />
          <WineEditor accountId={accountId} wine={wine} />
        </>
      ) : (
        <>
          <SheetField />
          <Separator />
          <WineDetails accountId={accountId} wine={wine} />
        </>
      )}
    </Page>
  );
}

function WineEditor({ accountId, wine }: { accountId: string; wine: Wine }) {
  const change = useChangeWine(accountId, wine.id);
  const reload = useReloadWine(accountId, wine.id);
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

  return <WineForm accountId={accountId} form={form} maxima={changeWineMaxima} />;
}

function WineMenu({ accountId, wine }: { accountId: string; wine: Wine }) {
  const { t } = useTranslation("cellar");
  const removal = useRemoveWine(accountId, wine.id);
  const [isAsking, setIsAsking] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const showsRemoving = useDelayedPending(isRemoving);

  async function remove() {
    setIsRemoving(true);
    try {
      await removal.run(wine.version);
      toast(t("wineRemoved"));
    } catch (error) {
      if (!isApiFailure(error)) throw error;
      if (isAccessChanged(error) || isWineGone(error)) return;
      if (error.code === "conflict.stale") {
        toast(t("changedElsewhere"));
        return;
      }
      const reference = referenceOf(error);
      toast(t("removeFailed"), {
        description: reference && <Reference traceId={reference} align="start" />,
      });
    } finally {
      setIsRemoving(false);
      setIsAsking(false);
    }
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={t("more")}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={() => setIsAsking(true)}>
            <Trash2 />
            {t("remove")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        isOpen={isAsking}
        title={t("removeWineTitle")}
        description={t("removeWineBodyEarly")}
        confirm={t("remove")}
        cancel={t("cancel")}
        onConfirm={() => void remove()}
        onCancel={() => setIsAsking(false)}
        isPending={isRemoving}
        showsSpinner={showsRemoving}
      />
    </>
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
