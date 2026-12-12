import { X } from "lucide-react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { Badge } from "@/ui/badge";
import { Suggestions } from "@/ui/suggestions";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange" | "readOnly" | "role"> & {
  label: string;
  tags: string[];
  suggestions: string[];
  value: string;
  onValueChange: (value: string) => void;
  onAdd: (texts: string[], rest: string) => void;
  onRemove: (index: number) => void;
  removeLabel: (tag: string) => string;
  invalidIndex?: number;
  isReadOnly?: boolean;
  isFull?: boolean;
};

export function TagInput({
  label,
  tags,
  suggestions,
  value,
  onValueChange,
  onAdd,
  onRemove,
  removeLabel,
  invalidIndex,
  isReadOnly = false,
  isFull = false,
  ref,
  onBlur,
  onKeyDown,
  ...input
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function onTextChange(event: React.ChangeEvent<HTMLInputElement>) {
    const pieces = event.target.value.split(",");
    const rest = pieces[pieces.length - 1];
    if (pieces.length > 1) onAdd(pieces.slice(0, -1), rest);
    else onValueChange(rest);
  }

  function onKey(event: React.KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (isReadOnly) return;
    if (event.key === "Enter" && !event.nativeEvent.isComposing && value.trim() !== "") {
      event.preventDefault();
      onAdd([value], "");
    }
    if (event.key === "Backspace" && value === "" && tags.length > 0) {
      onRemove(tags.length - 1);
    }
  }

  function onLeave(event: React.FocusEvent<HTMLInputElement>) {
    if (!isReadOnly && value.trim() !== "") onAdd([value], "");
    onBlur?.(event);
  }

  function onRemoveChip(index: number) {
    flushSync(() => onRemove(index));
    inputRef.current?.focus();
  }

  function setRefs(element: HTMLInputElement | null) {
    inputRef.current = element;
    if (typeof ref === "function") ref(element);
    else if (ref) ref.current = element;
  }

  return (
    <Suggestions
      label={label}
      suggestions={suggestions}
      onPick={(tag) => onAdd([tag], "")}
      isReadOnly={isReadOnly || isFull}
    >
      {(control) => (
        <div
          data-slot="tag-input"
          className="flex min-h-(--control-height) w-full flex-wrap items-center gap-1.5 rounded-lg border border-input px-2 py-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-3 has-[input[aria-invalid=true]]:ring-destructive/20 has-[input[aria-disabled=true]]:bg-input/50 dark:bg-input/30"
        >
          {tags.map((tag, index) => (
            <Badge
              key={`${index}-${tag}`}
              variant={index === invalidIndex ? "destructive" : "secondary"}
              className="h-6 gap-1 pr-1"
            >
              {tag}
              <button
                type="button"
                aria-label={removeLabel(tag)}
                disabled={isReadOnly}
                onClick={() => onRemoveChip(index)}
                className="rounded-full p-0.5 outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          <input
            {...input}
            {...control.input}
            ref={setRefs}
            value={value}
            readOnly={isReadOnly || isFull}
            aria-disabled={isFull || undefined}
            onChange={(event) => {
              control.onType();
              onTextChange(event);
            }}
            onKeyDown={(event) => {
              if (!control.onKey(event)) onKey(event);
            }}
            onBlur={(event) => {
              control.onLeave();
              onLeave(event);
            }}
            className="h-6 min-w-24 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground aria-disabled:cursor-not-allowed md:text-sm"
          />
        </div>
      )}
    </Suggestions>
  );
}
