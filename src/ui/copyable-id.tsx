import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/ui/button";

type Props = {
  label: string;
  value: string;
  copyLabel: string;
  copiedLabel: string;
  align?: "center" | "start";
};

const shownLength = 8;
const copiedForMs = 2000;

function CopyableId({ label, value, copyLabel, copiedLabel, align = "center" }: Props) {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function onCopy() {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), copiedForMs);
  }

  return (
    <p
      data-slot="copyable-id"
      className={cn(
        "flex items-center gap-1 text-xs text-muted-foreground",
        align === "center" ? "justify-center" : "justify-start",
      )}
    >
      {label}: <code className="tabular-nums">{value.slice(0, shownLength)}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={isCopied ? copiedLabel : copyLabel}
        onClick={onCopy}
      >
        {isCopied ? <Check /> : <Copy />}
      </Button>
    </p>
  );
}

export { CopyableId };
