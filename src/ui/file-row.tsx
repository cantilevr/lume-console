import { cn } from "cn";
import { Spinner } from "@/ui/spinner";

type Props = {
  icon: React.ReactNode;
  name: string;
  href?: string | null;
  detail: string;
  actions?: React.ReactNode;
  isBusy?: boolean;
  isInvalid?: boolean;
};

function FileRow({ icon, name, href, detail, actions, isBusy = false, isInvalid = false }: Props) {
  return (
    <div
      data-slot="file-row"
      data-invalid={isInvalid || undefined}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border p-3",
        isInvalid && "border-destructive",
      )}
    >
      <span aria-hidden className="shrink-0 text-muted-foreground [&_svg]:size-5">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="truncate text-sm font-medium underline-offset-4 hover:underline"
          >
            {name}
          </a>
        ) : (
          <span className="truncate text-sm font-medium">{name}</span>
        )}
        <span className="text-xs text-muted-foreground">{detail}</span>
      </div>
      {isBusy ? <Spinner aria-hidden /> : actions && <div className="flex gap-1">{actions}</div>}
    </div>
  );
}

export { FileRow };
