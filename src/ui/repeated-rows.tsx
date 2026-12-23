import { cn } from "cn";
import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import { Button } from "@/ui/button";

type RowsProps = {
  children: React.ReactNode;
  addLabel: string;
  onAdd: () => void;
  isAddDisabled?: boolean;
  addHint?: string;
  addRef?: React.Ref<HTMLButtonElement>;
};

export function RepeatedRows({
  children,
  addLabel,
  onAdd,
  isAddDisabled = false,
  addHint,
  addRef,
}: RowsProps) {
  const hintId = useId();

  return (
    <div data-slot="repeated-rows" className="flex flex-col gap-3">
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          ref={addRef}
          type="button"
          variant="outline"
          disabled={isAddDisabled}
          aria-describedby={addHint ? hintId : undefined}
          onClick={onAdd}
        >
          <Plus data-icon="inline-start" />
          {addLabel}
        </Button>
        {addHint && (
          <span id={hintId} className="text-sm text-muted-foreground">
            {addHint}
          </span>
        )}
      </div>
    </div>
  );
}

type RowProps = {
  children: React.ReactNode;
  removeLabel: string;
  onRemove: () => void;
  isRemoveDisabled?: boolean;
};

export function RepeatedRow({
  children,
  removeLabel,
  onRemove,
  isRemoveDisabled = false,
}: RowProps) {
  return (
    <div data-slot="repeated-row" className="flex flex-wrap items-start gap-3">
      {children}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={removeLabel}
        disabled={isRemoveDisabled}
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

const widths = {
  narrow: "w-32",
  medium: "w-full sm:w-48",
  wide: "min-w-48 flex-1",
};

type FieldProps = {
  children: React.ReactNode;
  width: keyof typeof widths;
};

export function RepeatedRowField({ children, width }: FieldProps) {
  return (
    <div data-slot="repeated-row-field" className={cn("flex flex-col gap-2", widths[width])}>
      {children}
    </div>
  );
}
