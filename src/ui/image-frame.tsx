import { cn } from "cn";
import { initialsOf } from "@/ui/initials";
import { Spinner } from "@/ui/spinner";

type Props = (
  | { name: string; icon?: never }
  | { icon: React.ReactNode; name?: never }
) & {
  src: string | null;
  isBusy?: boolean;
  isInvalid?: boolean;
  onDropFile?: (file: File) => void;
};

function ImageFrame({ src, name, icon, isBusy = false, isInvalid = false, onDropFile }: Props) {
  return (
    <div
      data-slot="image-frame"
      data-invalid={isInvalid || undefined}
      className={cn(
        "relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted",
        isInvalid && "border-destructive",
      )}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) onDropFile?.(file);
      }}
    >
      {src ? (
        <img src={src} alt="" className={cn("size-full object-contain", isBusy && "opacity-40")} />
      ) : icon ? (
        <span aria-hidden className="text-muted-foreground [&_svg]:size-8">
          {icon}
        </span>
      ) : (
        <span aria-hidden className="text-lg font-medium text-muted-foreground">
          {initialsOf(name ?? "")}
        </span>
      )}
      {isBusy && <Spinner aria-hidden className="absolute size-5" />}
    </div>
  );
}

export { ImageFrame };
