import { cn } from "cn";
import { useId, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/ui/popover";

export type SuggestionControl = {
  input: {
    role: "combobox";
    "aria-autocomplete": "list";
    "aria-expanded": boolean;
    "aria-controls": string | undefined;
    "aria-activedescendant": string | undefined;
    autoComplete: "off";
  };
  /** Call as the input's text changes: the list opens on what's typed, the first highlighted. */
  onType: () => void;
  /** Call first in the input's onKeyDown: true when it moved or picked, and the key is spent. */
  onKey: (event: React.KeyboardEvent<HTMLInputElement>) => boolean;
  /** Call as the input is left. */
  onLeave: () => void;
};

type Props = {
  label: string;
  suggestions: string[];
  onPick: (suggestion: string) => void;
  /** While its input takes no text, as while saving or when full: no list, until typed in again. */
  isReadOnly?: boolean;
  /** The element the list opens under, holding the input the control's props go on. */
  children: (control: SuggestionControl) => React.ReactElement;
};

export function Suggestions({ label, suggestions, onPick, isReadOnly = false, children }: Props) {
  const listId = useId();
  const [isTyping, setIsTyping] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  if (isReadOnly && isTyping) setIsTyping(false);
  const isOpen = !isReadOnly && isTyping && suggestions.length > 0;
  const active = Math.min(highlighted, suggestions.length - 1);
  const optionId = (index: number) => `${listId}-${index}`;

  function pick(suggestion: string) {
    setIsTyping(false);
    onPick(suggestion);
  }

  const control: SuggestionControl = {
    input: {
      role: "combobox",
      "aria-autocomplete": "list",
      "aria-expanded": isOpen,
      "aria-controls": isOpen ? listId : undefined,
      "aria-activedescendant": isOpen ? optionId(active) : undefined,
      autoComplete: "off",
    },
    onType() {
      setIsTyping(true);
      setHighlighted(0);
    },
    onKey(event) {
      if (!isOpen || event.nativeEvent.isComposing) return false;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlighted((active + step + suggestions.length) % suggestions.length);
        return true;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        pick(suggestions[active]);
        return true;
      }
      return false;
    },
    onLeave() {
      setIsTyping(false);
    },
  };

  return (
    <Popover open={isOpen} onOpenChange={(open) => setIsTyping(open)}>
      <PopoverAnchor asChild data-suggestions={listId}>
        {children(control)}
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-44 p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(`[data-suggestions="${listId}"]`)
          )
            event.preventDefault();
        }}
      >
        <ul id={listId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              ref={(option) => {
                if (option && index === active) option.scrollIntoView({ block: "nearest" });
              }}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setHighlighted(index)}
              onClick={() => pick(suggestion)}
              className={cn(
                "flex min-h-(--control-height) cursor-default items-center rounded-sm px-2 py-1.5 text-sm select-none",
                index === active && "bg-accent text-accent-foreground",
              )}
            >
              {suggestion}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
