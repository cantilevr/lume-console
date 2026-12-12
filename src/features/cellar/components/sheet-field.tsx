import { FileText, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { type FileProblem, fileRefusal } from "./file-refusal";
import { useChangeSheet } from "@/features/cellar/api/use-change-sheet";
import {
  acceptedSheetTypes,
  checkedSheet,
  usePrepareSheetUpload,
} from "@/features/cellar/api/use-prepare-sheet-upload";
import { useRemoveSheet } from "@/features/cellar/api/use-remove-sheet";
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
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { FieldDescription } from "@/ui/field";
import { FileButton } from "@/ui/file-button";
import { FileField } from "@/ui/file-field";
import { FileRow } from "@/ui/file-row";

type OnChanged = (sent: number, wine: Wine) => void;

type Props =
  | { wine: Wine; isReadOnly: true }
  | {
      accountId: string;
      wine: Wine;
      onChanged?: OnChanged;
      isFormSaving: boolean;
      isReadOnly?: false;
    };

const fileCodes = ["cellar.sheet.wrong_type", "cellar.sheet.too_large"];

// 10 MB takes longer than a photo on a slow line.
const sheetUploadTimeoutMs = 120_000;

export function SheetField(props: Props) {
  const { t } = useTranslation("cellar");

  if (props.isReadOnly) {
    return <FileField legend={t("sheet")} file={<SheetRow wine={props.wine} />} />;
  }
  return <SheetEditor {...props} />;
}

type EditorProps = {
  accountId: string;
  wine: Wine;
  onChanged?: OnChanged;
  isFormSaving: boolean;
};

function SheetEditor({ accountId, wine, onChanged, isFormSaving }: EditorProps) {
  const { t } = useTranslation("cellar");
  const { t: platformText } = useTranslation("platform");
  const { can } = useAccess();
  const sheet = useSheet(accountId, wine, onChanged);
  const canUpload = can("cellar:sheets:upload") && can("cellar:sheets:change");
  const canRemove = can("cellar:sheets:remove") && wine.sheetUrl !== null;
  const isBusy = sheet.isUploading || sheet.isRemoving;
  const showsRemoving = useDelayedPending(sheet.isRemoving);

  const fileButton = {
    ref: sheet.uploadButton,
    size: "sm",
    accept: acceptedSheetTypes,
    isPending: isBusy,
    disabled: isFormSaving,
    onPick: sheet.upload,
  } as const;

  return (
    <FileField
      ref={sheet.group}
      legend={t("sheet")}
      file={
        wine.sheetUrl || sheet.isUploading ? (
          <SheetRow
            wine={wine}
            isUploading={sheet.isUploading}
            isInvalid={sheet.problem?.isFileRefused}
            actions={
              (canUpload || canRemove) && (
                <>
                  {canUpload && (
                    <FileButton variant="ghost" {...fileButton}>
                      {t("change")}
                    </FileButton>
                  )}
                  {canRemove && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      isPending={isBusy}
                      disabled={isFormSaving}
                      onClick={sheet.ask}
                    >
                      {t("remove")}
                    </Button>
                  )}
                </>
              )
            }
          />
        ) : canUpload ? (
          <FileButton variant="outline" {...fileButton}>
            <Upload data-icon="inline-start" />
            {t("uploadSheet")}
          </FileButton>
        ) : (
          <NotSet />
        )
      }
      hint={canUpload || canRemove ? t("sheetHint") : undefined}
      status={sheet.isSaved ? platformText("saved") : undefined}
      error={sheet.problem?.text}
      footer={
        sheet.problem?.reference && <Reference traceId={sheet.problem.reference} align="start" />
      }
      onDropFile={canUpload && !isBusy && !isFormSaving ? sheet.upload : undefined}
    >
      <ConfirmDialog
        isOpen={sheet.isAsking}
        title={t("removeSheetTitle")}
        description={t("removeSheetBodyEarly")}
        confirm={t("remove")}
        cancel={t("cancel")}
        onConfirm={sheet.remove}
        onCancel={sheet.stopAsking}
        isPending={sheet.isRemoving}
        showsSpinner={showsRemoving}
      />
    </FileField>
  );
}

type RowProps = {
  wine: Wine;
  isUploading?: boolean;
  isInvalid?: boolean;
  actions?: React.ReactNode;
};

function SheetRow({ wine, isUploading = false, isInvalid, actions }: RowProps) {
  const { t } = useTranslation("cellar");

  if (!wine.sheetUrl && !isUploading) return <NotSet />;
  return (
    <FileRow
      icon={<FileText />}
      name={t("sheet")}
      href={wine.sheetUrl}
      detail={isUploading ? t("uploading") : "PDF"}
      isBusy={isUploading}
      isInvalid={isInvalid}
      actions={actions}
    />
  );
}

function NotSet() {
  const { t } = useTranslation("cellar");
  return <FieldDescription>{t("notSet")}</FieldDescription>;
}

function useSheet(accountId: string, wine: Wine, onChanged: OnChanged | undefined) {
  const { t } = useTranslation("cellar");
  const { t: platformText } = useTranslation("platform");
  const prepare = usePrepareSheetUpload(accountId, wine.id);
  const change = useChangeSheet(accountId, wine.id, onChanged);
  const removal = useRemoveSheet(accountId, wine.id, onChanged);
  const [isUploading, setIsUploading] = useState(false);
  const [problem, setProblem] = useState<FileProblem | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const { isSaved, showSaved, hideSaved } = useSavedFor(savedMs, isUploading);
  const afterRemoving = useFocusAfterRemoving(wine.sheetUrl === null);

  async function upload(file: File) {
    setProblem(null);
    const checked = checkedSheet(file);
    if (checked.refusal !== null) {
      setProblem(fileRefusal(checked.refusal, file));
      return;
    }
    // The buttons give way to the row's spinner: focus stays in the field rather than on the page.
    const group = afterRemoving.group.current;
    if (group?.contains(document.activeElement)) group.focus();
    setIsUploading(true);
    try {
      const { url, key } = await prepare.run(checked.upload);
      await uploadToStorage(url, file, sheetUploadTimeoutMs);
      await change.run(key);
      showSaved();
    } catch (error) {
      showFailure(error, t("sheetFailed"), file);
    } finally {
      setIsUploading(false);
    }
  }

  async function remove() {
    setProblem(null);
    hideSaved();
    try {
      await removal.run();
      afterRemoving.focusOnceRemoved();
    } catch (error) {
      showFailure(error, t("sheetRemoveFailed"));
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
