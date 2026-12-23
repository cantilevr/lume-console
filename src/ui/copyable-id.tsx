import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { Button } from "@/ui/button";
import { useCopied } from "@/ui/use-copied";

type Props = {
  label: string;
  value: string;
  copyLabel: string;
  copiedLabel: string;
  align?: "center" | "start";
};

const SHOWN_LENGTH = 8;

function CopyableId({ label, value, copyLabel, copiedLabel, align = "center" }: Props) {
  const { isCopied, copy } = useCopied(value);

  return (
    <p
      data-slot="copyable-id"
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground",
        align === "center" ? "justify-center" : "justify-start",
      )}
    >
      {label}: <code className="tabular-nums">{value.slice(0, SHOWN_LENGTH)}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={isCopied ? copiedLabel : copyLabel}
        onClick={() => void copy()}
      >
        {isCopied ? <Check /> : <Copy />}
      </Button>
    </p>
  );
}

export { CopyableId };
