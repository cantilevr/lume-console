import { ImageUp, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { uploadToStorage } from "@/features/account/api/upload-to-storage";
import { type Account, useAccount, useReloadAccount } from "@/features/account/api/use-account";
import { useChangeLogo } from "@/features/account/api/use-change-logo";
import {
  acceptedLogoTypes,
  checkedLogo,
  usePrepareLogoUpload,
} from "@/features/account/api/use-prepare-logo-upload";
import { useRemoveLogo } from "@/features/account/api/use-remove-logo";
import { useAccess } from "@/platform/access/use-access";
import { isAccessChanged } from "@/platform/api/access-changed";
import { isApiFailure } from "@/platform/api/failures";
import { failureOf } from "@/platform/errors/failure-of";
import { type Failure, FormAlert } from "@/platform/errors/form-alert";
import { Reference } from "@/platform/errors/reference";
import { savedMs, useSavedFor } from "@/platform/forms/use-saved-for";
import { textFor } from "@/platform/i18n/text-for";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { FileButton } from "@/ui/file-button";
import { ImageField } from "@/ui/image-field";
import { ImageFrame } from "@/ui/image-frame";

type Props = {
  accountId: string;
  onChanged?: (sent: number, account: Account) => void;
};

type Problem = {
  text: string;
  reference: string | null;
  isFileRefused: boolean;
};

const fileCodes = ["account.logo.wrong_type", "account.logo.too_large"];

const megabyte = 1_048_576;

export function LogoField({ accountId, onChanged }: Props) {
  const { t } = useTranslation("account");
  const { t: platformText } = useTranslation("platform");
  const { can } = useAccess();
  const account = useAccount(accountId);
  const logo = useLogo(accountId, onChanged);
  const canUpload = can("account:logo:upload") && can("account:logo:change");
  const canRemove = can("account:logo:remove") && account.logoUrl !== null;
  const isBusy = logo.isUploading || logo.isRemoving;
  const showsRemoving = useDelayedPending(logo.isRemoving);

  return (
    <ImageField
      ref={logo.group}
      legend={t("logo")}
      frame={
        <ImageFrame
          src={logo.preview ?? account.logoUrl}
          name={account.name}
          isBusy={logo.isUploading}
          isInvalid={logo.problem?.isFileRefused}
          onDropFile={canUpload && !isBusy ? logo.upload : undefined}
        />
      }
      actions={
        (canUpload || canRemove) && (
          <>
            {canUpload && (
              <FileButton
                ref={logo.uploadButton}
                variant="outline"
                accept={acceptedLogoTypes}
                isPending={isBusy}
                onPick={logo.upload}
              >
                {account.logoUrl ? (
                  <Pencil data-icon="inline-start" />
                ) : (
                  <ImageUp data-icon="inline-start" />
                )}
                {account.logoUrl ? t("change") : t("uploadLogo")}
              </FileButton>
            )}
            {canRemove && (
              <Button type="button" variant="ghost" isPending={isBusy} onClick={logo.ask}>
                <Trash2 data-icon="inline-start" />
                {t("remove")}
              </Button>
            )}
          </>
        )
      }
      hint={t("logoHint")}
      status={logo.isSaved ? platformText("saved") : undefined}
      error={logo.problem?.text}
      footer={
        logo.problem?.reference && <Reference traceId={logo.problem.reference} align="start" />
      }
    >
      <FormAlert failure={logo.stale} />
      <ConfirmDialog
        isOpen={logo.isAsking}
        title={t("removeLogoTitle")}
        description={t("removeLogoBody")}
        confirm={t("remove")}
        cancel={t("cancel")}
        onConfirm={logo.remove}
        onCancel={logo.stopAsking}
        isPending={logo.isRemoving}
        showsSpinner={showsRemoving}
      />
    </ImageField>
  );
}

function useLogo(accountId: string, onChanged: Props["onChanged"]) {
  const { t } = useTranslation("account");
  const { t: platformText } = useTranslation("platform");
  const account = useAccount(accountId);
  const prepare = usePrepareLogoUpload(accountId);
  const change = useChangeLogo(accountId);
  const removal = useRemoveLogo(accountId);
  const reload = useReloadAccount(accountId);
  const [preview, setPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const { isSaved, showSaved, hideSaved } = useSavedFor(savedMs, isUploading);
  const afterRemoving = useFocusAfterRemoving(account.logoUrl === null);

  async function upload(file: File) {
    clearFailures();
    const checked = checkedLogo(file);
    if (checked.refusal !== null) {
      setProblem(fileRefusal(checked.refusal, file));
      return;
    }
    const shown = URL.createObjectURL(file);
    setPreview(shown);
    setIsUploading(true);
    try {
      const sent = account.version;
      const { url, key } = await prepare.run(checked.upload);
      await uploadToStorage(url, file);
      const changed = await change.run({ key, version: sent });
      onChanged?.(sent, changed);
      showSaved();
    } catch (error) {
      showFailure(error, t("logoFailed"), file);
    } finally {
      setIsUploading(false);
      setPreview(null);
      URL.revokeObjectURL(shown);
    }
  }

  async function remove() {
    clearFailures();
    hideSaved();
    const sent = account.version;
    try {
      const removed = await removal.run(sent);
      onChanged?.(sent, removed);
      afterRemoving.focusOnceRemoved();
    } catch (error) {
      showFailure(error, t("logoRemoveFailed"));
    } finally {
      setIsAsking(false);
    }
  }

  async function loadLatest() {
    setIsLoadingLatest(true);
    try {
      await reload();
      setIsStale(false);
    } catch (error) {
      setIsStale(false);
      showFailure(error, platformText("checkConnection"));
    } finally {
      setIsLoadingLatest(false);
    }
  }

  function showFailure(error: unknown, unreachable: string, file?: File) {
    if (!isApiFailure(error)) throw error;
    if (isAccessChanged(error)) return;
    if (error.code === "conflict.stale") {
      setIsStale(true);
      return;
    }
    const fileCode = error.fields.find((refusal) => fileCodes.includes(refusal.code))?.code;
    if (fileCode && file) {
      setProblem(fileRefusal(fileCode, file));
      return;
    }
    const failure = failureOf(error, {
      unreachable,
      bug: platformText("consoleBug"),
      fields: ["key"],
    });
    setProblem({ ...failure, isFileRefused: false });
  }

  function fileRefusal(code: string, file: File): Problem {
    return {
      text: textFor({ code, params: { size: Math.ceil((file.size / megabyte) * 10) / 10 } }),
      reference: null,
      isFileRefused: true,
    };
  }

  function clearFailures() {
    setProblem(null);
    setIsStale(false);
  }

  const stale: Failure | null = isStale
    ? {
        text: platformText("conflict.stale"),
        reference: null,
        loadLatest,
        isLoading: isLoadingLatest,
      }
    : null;

  return {
    preview,
    problem,
    stale,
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

function useFocusAfterRemoving(isRemoved: boolean) {
  const uploadButton = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLFieldSetElement>(null);
  const [isFocusing, setIsFocusing] = useState(false);

  useEffect(() => {
    if (!isFocusing || !isRemoved) return;
    setIsFocusing(false);
    (uploadButton.current ?? group.current)?.focus();
  }, [isFocusing, isRemoved]);

  return { uploadButton, group, focusOnceRemoved: () => setIsFocusing(true) };
}
