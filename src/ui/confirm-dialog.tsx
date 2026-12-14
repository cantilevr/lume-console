import { useRef } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/ui/alert-dialog";
import { Spinner } from "@/ui/spinner";

type Props = {
  isOpen: boolean;
  title: string;
  description?: string;
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending?: boolean;
  showsSpinner?: boolean;
  isDestructive?: boolean;
  focusOnClose?: () => Promise<void>;
  children?: React.ReactNode;
};

function ConfirmDialog({
  isOpen,
  title,
  description,
  confirm,
  cancel,
  onConfirm,
  onCancel,
  isPending = false,
  showsSpinner = false,
  isDestructive = true,
  focusOnClose,
  children,
}: Props) {
  const opener = useRef<HTMLElement | null>(null);

  async function focusAsItCloses() {
    await focusOnClose?.();
    if (document.activeElement !== document.body) return;
    if (opener.current?.isConnected) opener.current.focus();
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && !isPending && onCancel()}>
      <AlertDialogContent
        {...(!description && { "aria-describedby": undefined })}
        onOpenAutoFocus={() => {
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          void focusAsItCloses();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription asChild>
              <div className="grid gap-1.5">
                <p>{description}</p>
                {children}
              </div>
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant={isDestructive ? "destructive" : "default"}
            disabled={isPending}
            aria-busy={isPending || undefined}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {showsSpinner && <Spinner data-icon="inline-start" aria-hidden />}
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ConfirmDialogLine({ children }: { children: React.ReactNode }) {
  return <p>{children}</p>;
}

export { ConfirmDialog, ConfirmDialogLine };
