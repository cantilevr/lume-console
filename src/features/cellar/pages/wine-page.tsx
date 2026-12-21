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
} from "@/features/cellar/api/use-change-wine";
import { usePublishWine } from "@/features/cellar/api/use-publish-wine";
import { useRemoveWine } from "@/features/cellar/api/use-remove-wine";
import { useUnpublishWine } from "@/features/cellar/api/use-unpublish-wine";
import { isWineGone, useReloadWine, useWine } from "@/features/cellar/api/use-wine";
import { MissingAlert } from "@/features/cellar/components/missing-alert";
import { PhotoField } from "@/features/cellar/components/photo-field";
import { SheetField } from "@/features/cellar/components/sheet-field";
import { WineDetails } from "@/features/cellar/components/wine-details";
import { linkToDuplicate, WineForm } from "@/features/cellar/components/wine-form";
import { WineStatusBadge } from "@/features/cellar/components/wine-status-badge";
import { WineThumbnail } from "@/features/cellar/components/wine-thumbnail";
import type { Wine, WineChange } from "@/features/cellar/model/wine";
import { wineTitle } from "@/features/cellar/model/wine-name";
import { useAccess } from "@/platform/access/use-access";
import { isAccessChanged } from "@/platform/api/access-changed";
import { isApiFailure } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { duplicateOffers } from "@/platform/forms/formats-field";
import { type LumeFormState, useLumeForm } from "@/platform/forms/use-lume-form";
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
import { FieldColumns } from "@/ui/field-columns";
import { FormSkeleton } from "@/ui/form-skeleton";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { Separator } from "@/ui/separator";

type Props = {
  accountId: string;
  wineId: string;
};

export function WinePage({ accountId, wineId }: Props) {
  const { can } = useAccess();
  const { wine, isGone } = useWine(accountId, wineId);

  if (isGone) return <WineGonePage accountId={accountId} />;
  return can("cellar:wines:change") ? (
    <WineEditor key={wine.id} accountId={accountId} wine={wine} />
  ) : (
    <WineReader accountId={accountId} wine={wine} />
  );
}

type WineProps = {
  accountId: string;
  wine: Wine;
};

function WineEditor({ accountId, wine }: WineProps) {
  const { t } = useTranslation("cellar");
  const change = useChangeWine(accountId, wine.id);
  const reload = useReloadWine(accountId, wine.id);
  const { languages } = useAccount(accountId);
  const form = useLumeForm({
    schema: changeWineSchema,
    defaults: valuesOf(wine),
    action: change,
    checks: (values) => duplicateOffers(values.offers, "offers", languages),
    linkFor: linkToDuplicate(accountId, t("openDuplicate")),
    edits: {
      valuesOf,
      loadLatest: async () => valuesOf(await reload()),
      sends: "whole",
    },
  });

  return (
    <Page>
      <WineHeader accountId={accountId} wine={wine} form={form} />
      <MissingAlert wine={wine} />
      <FieldColumns>
        <PhotoField
          accountId={accountId}
          wine={wine}
          onChanged={takenBy(form)}
          isFormSaving={form.isSaving}
        />
        <SheetField
          accountId={accountId}
          wine={wine}
          onChanged={takenBy(form)}
          isFormSaving={form.isSaving}
        />
      </FieldColumns>
      <Separator />
      <WineForm accountId={accountId} form={form} maxima={changeWineMaxima} />
    </Page>
  );
}

function WineReader({ accountId, wine }: WineProps) {
  return (
    <Page>
      <WineHeader accountId={accountId} wine={wine} />
      <MissingAlert wine={wine} />
      <SheetField wine={wine} isReadOnly />
      <Separator />
      <WineDetails accountId={accountId} wine={wine} />
    </Page>
  );
}

type HeaderProps = WineProps & {
  form?: LumeFormState<WineChange>;
};

function WineHeader({ accountId, wine, form }: HeaderProps) {
  const { t, i18n } = useTranslation("cellar");
  const { can } = useAccess();
  const { languages } = useAccount(accountId);
  const title = wineTitle(wine, languages, i18n.resolvedLanguage as Language) ?? t("wine");
  const canPublish = wine.status === "DRAFT" && can("cellar:wines:publish");
  const canUnpublish = wine.status === "PUBLISHED" && can("cellar:wines:unpublish");

  return (
    <PageHeader
      title={title}
      image={<WineThumbnail wine={wine} size="xl" />}
      badge={<WineStatusBadge wine={wine} />}
      actions={
        <>
          {canPublish && <PublishButton accountId={accountId} wine={wine} form={form} />}
          {canUnpublish && <UnpublishButton accountId={accountId} wine={wine} form={form} />}
          {can("cellar:wines:remove") && <WineMenu accountId={accountId} wine={wine} />}
        </>
      }
    />
  );
}

function PublishButton({ accountId, wine, form }: HeaderProps) {
  const { t } = useTranslation("cellar");
  const publish = usePublishWine(accountId, wine.id, takenBy(form));
  const [isAsking, setIsAsking] = useState(false);
  const [isSaveRefused, setIsSaveRefused] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const showsSpinner = useDelayedPending(isPublishing);

  async function run(saveFirst: boolean) {
    setIsPublishing(true);
    try {
      if (saveFirst && !(await form?.submit())) {
        setIsSaveRefused(true);
        return;
      }
      await publish.run();
    } catch (error) {
      toastFailure(error, t("publishFailed"), t("changedElsewhere"));
    } finally {
      setIsPublishing(false);
      setIsAsking(false);
    }
  }

  function onPublish() {
    setIsSaveRefused(false);
    if (form?.isChanged) setIsAsking(true);
    else void run(false);
  }

  return (
    <>
      <Button
        type="button"
        disabled={wine.missing.length > 0 || form?.isSaving}
        isPending={isPublishing}
        showsSpinner={showsSpinner}
        onClick={onPublish}
      >
        {t("publish")}
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        title={t("saveBeforePublishTitle")}
        confirm={t("saveAndPublish")}
        cancel={t("cancel")}
        onConfirm={() => void run(true)}
        onCancel={() => setIsAsking(false)}
        isPending={isPublishing}
        showsSpinner={showsSpinner}
        isDestructive={false}
        focusOnClose={isSaveRefused ? form?.focusFirstError : undefined}
      />
    </>
  );
}

function UnpublishButton({ accountId, wine, form }: HeaderProps) {
  const { t } = useTranslation("cellar");
  const unpublish = useUnpublishWine(accountId, wine.id, takenBy(form));
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const showsSpinner = useDelayedPending(isUnpublishing);

  async function run() {
    setIsUnpublishing(true);
    try {
      await unpublish.run();
    } catch (error) {
      toastFailure(error, t("unpublishFailed"), t("changedElsewhere"));
    } finally {
      setIsUnpublishing(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={form?.isSaving}
      isPending={isUnpublishing}
      showsSpinner={showsSpinner}
      onClick={() => void run()}
    >
      {t("unpublish")}
    </Button>
  );
}

function WineMenu({ accountId, wine }: WineProps) {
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
      toastFailure(error, t("removeFailed"), t("changedElsewhere"));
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
        description={t("removeWineBody")}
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

function takenBy(form: HeaderProps["form"]) {
  return form && ((sent: number, wine: Wine) => form.takeVersion(sent, wine.version));
}

function toastFailure(error: unknown, failed: string, changedElsewhere: string) {
  if (!isApiFailure(error)) throw error;
  if (isAccessChanged(error) || isWineGone(error) || error.code === "cellar.wine.incomplete") {
    return;
  }
  if (error.code === "conflict.stale") {
    toast(changedElsewhere);
    return;
  }
  const reference = referenceOf(error);
  toast(failed, { description: reference && <Reference traceId={reference} align="start" /> });
}

export function WineSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton hasImage line="text" />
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
