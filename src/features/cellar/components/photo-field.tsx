import { useLocation } from "@tanstack/react-router";
import { ImageUp, Pencil, Trash2, Wine as Bottle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useChangePhoto } from "@/features/cellar/api/use-change-photo";
import {
  acceptedPhotoTypes,
  checkedPhoto,
  usePreparePhotoUpload,
} from "@/features/cellar/api/use-prepare-photo-upload";
import { useRemovePhoto } from "@/features/cellar/api/use-remove-photo";
import { isWineGone } from "@/features/cellar/api/use-wine";
import type { Wine } from "@/features/cellar/api/use-wines";
import { useAccess } from "@/platform/access/use-access";
import { isAccessChanged } from "@/platform/api/access-changed";
import { isApiFailure } from "@/platform/api/failures";
import { uploadToStorage } from "@/platform/api/upload-to-storage";
import { useFocusAfterRemoving } from "@/platform/document/use-focus-after-removing";
import { failureOf } from "@/platform/errors/failure-of";
import { Reference } from "@/platform/errors/reference";
import { savedMs, useSavedFor } from "@/platform/forms/use-saved-for";
import { textFor } from "@/platform/i18n/text-for";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { FileButton } from "@/ui/file-button";
import { ImageField } from "@/ui/image-field";
import { ImageFrame } from "@/ui/image-frame";

declare module "@tanstack/history" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only an interface
  interface HistoryState {
    wineSavedAt?: number;
  }
}

/** The history state Add a wine opens the wine with, so its "Saved" shows beside the photo's hint. */
export function wineSavedNow() {
  return { wineSavedAt: Date.now() };
}

type OnChanged = (sent: number, wine: Wine) => void;

type Props = {
  accountId: string;
  wine: Wine;
  onChanged?: OnChanged;
  isFormSaving: boolean;
};

type Problem = {
  text: string;
  reference: string | null;
  isFileRefused: boolean;
};

const fileCodes = ["listing.photo.wrong_type", "listing.photo.too_large"];

const megabyte = 1_048_576;

export function PhotoField({ accountId, wine, onChanged, isFormSaving }: Props) {
  const { t } = useTranslation("cellar");
  const { t: platformText } = useTranslation("platform");
  const { can } = useAccess();
  const photo = usePhoto(accountId, wine, onChanged);
  const canUpload = can("cellar:photos:upload") && can("cellar:photos:change");
  const canRemove = can("cellar:photos:remove") && wine.photoUrl !== null;
  const isBusy = photo.isUploading || photo.isRemoving;
  const showsRemoving = useDelayedPending(photo.isRemoving);

  return (
    <ImageField
      ref={photo.group}
      legend={t("photo")}
      frame={
        <ImageFrame
          src={photo.preview ?? wine.photoUrl}
          icon={<Bottle />}
          isBusy={photo.isUploading}
          isInvalid={photo.problem?.isFileRefused}
          onDropFile={canUpload && !isBusy && !isFormSaving ? photo.upload : undefined}
        />
      }
      actions={
        (canUpload || canRemove) && (
          <>
            {canUpload && (
              <FileButton
                ref={photo.uploadButton}
                variant="outline"
                accept={acceptedPhotoTypes}
                isPending={isBusy}
                disabled={isFormSaving}
                onPick={photo.upload}
              >
                {wine.photoUrl ? (
                  <Pencil data-icon="inline-start" />
                ) : (
                  <ImageUp data-icon="inline-start" />
                )}
                {wine.photoUrl ? t("change") : t("uploadPhoto")}
              </FileButton>
            )}
            {canRemove && (
              <Button
                type="button"
                variant="ghost"
                isPending={isBusy}
                disabled={isFormSaving}
                onClick={photo.ask}
              >
                <Trash2 data-icon="inline-start" />
                {t("remove")}
              </Button>
            )}
          </>
        )
      }
      hint={t("photoHint")}
      status={photo.isSaved ? platformText("saved") : undefined}
      error={photo.problem?.text}
      footer={
        photo.problem?.reference && <Reference traceId={photo.problem.reference} align="start" />
      }
    >
      <ConfirmDialog
        isOpen={photo.isAsking}
        title={t("removePhotoTitle")}
        description={t("removePhotoBody")}
        confirm={t("remove")}
        cancel={t("cancel")}
        onConfirm={photo.remove}
        onCancel={photo.stopAsking}
        isPending={photo.isRemoving}
        showsSpinner={showsRemoving}
      />
    </ImageField>
  );
}

function usePhoto(accountId: string, wine: Wine, onChanged: OnChanged | undefined) {
  const { t } = useTranslation("cellar");
  const { t: platformText } = useTranslation("platform");
  const prepare = usePreparePhotoUpload(accountId, wine.id);
  const change = useChangePhoto(accountId, wine.id, onChanged);
  const removal = useRemovePhoto(accountId, wine.id, onChanged);
  const wineSavedAt = useLocation({ select: (location) => location.state.wineSavedAt ?? null });
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const { isSaved, showSaved, hideSaved } = useSavedFor(savedMs, isUploading, wineSavedAt);
  const afterRemoving = useFocusAfterRemoving(wine.photoUrl === null);

  async function upload(file: File) {
    setProblem(null);
    const checked = checkedPhoto(file);
    if (checked.refusal !== null) {
      setProblem(fileRefusal(checked.refusal, file));
      return;
    }
    const shown = URL.createObjectURL(file);
    setPreview(shown);
    setIsUploading(true);
    try {
      const { url, key } = await prepare.run(checked.upload);
      await uploadToStorage(url, file);
      await change.run(key);
      showSaved();
    } catch (error) {
      showFailure(error, t("photoFailed"), file);
    } finally {
      setIsUploading(false);
      setPreview(null);
      URL.revokeObjectURL(shown);
    }
  }

  async function remove() {
    setProblem(null);
    hideSaved();
    try {
      await removal.run();
      afterRemoving.focusOnceRemoved();
    } catch (error) {
      showFailure(error, t("photoRemoveFailed"));
    } finally {
      setIsAsking(false);
    }
  }

  function showFailure(error: unknown, failed: string, file?: File) {
    if (!isApiFailure(error)) throw error;
    if (isAccessChanged(error) || isWineGone(error)) return;
    if (error.code === "conflict.stale") {
      toast(t("changedElsewhere"));
      return;
    }
    const fileCode = error.fields.find((refusal) => fileCodes.includes(refusal.code))?.code;
    if (fileCode && file) {
      setProblem(fileRefusal(fileCode, file));
      return;
    }
    const failure = failureOf(error, {
      unreachable: failed,
      bug: platformText("consoleBug"),
      fields: ["key"],
    });
    setProblem({ ...failure, isFileRefused: false });
  }

  return {
    preview,
    problem,
    isSaved,
    isUploading,
    isRemoving: removal.pending,
    isAsking,
    uploadButton: afterRemoving.uploadButton,
    group: afterRemoving.group,
    upload: (file: File) => void upload(file),
    remove: () => void remove(),
    ask: () => setIsAsking(true),
    stopAsking: () => setIsAsking(false),
  };
}

function fileRefusal(code: string, file: File): Problem {
  return {
    text: textFor({ code, params: { size: Math.ceil((file.size / megabyte) * 10) / 10 } }),
    reference: null,
    isFileRefused: true,
  };
}
