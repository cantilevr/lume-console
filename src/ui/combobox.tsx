import { cn } from "cn";
import { useId, useState } from "react";
import { Input } from "@/ui/input";
import { Popover, PopoverAnchor, PopoverContent } from "@/ui/popover";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange" | "role"> & {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  suggestions: string[];
  onPick: (suggestion: string) => void;
};

export function Combobox({
  label,
  value,
  onValueChange,
  suggestions,
  onPick,
  className,
  onKeyDown,
  onBlur,
  ...input
}: Props) {
  const listId = useId();
  const [isTyping, setIsTyping] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const isOpen = isTyping && suggestions.length > 0;
  const active = Math.min(highlighted, suggestions.length - 1);
  const optionId = (index: number) => `${listId}-${index}`;

  function pick(suggestion: string) {
    setIsTyping(false);
    onPick(suggestion);
  }

  function onType(event: React.ChangeEvent<HTMLInputElement>) {
    setIsTyping(true);
    setHighlighted(0);
    onValueChange(event.target.value);
  }

  function onKey(event: React.KeyboardEvent<HTMLInputElement>) {
    if (isOpen && !event.nativeEvent.isComposing) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlighted((active + step + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        pick(suggestions[active]);
        return;
      }
    }
    onKeyDown?.(event);
  }

  function onLeave(event: React.FocusEvent<HTMLInputElement>) {
    setIsTyping(false);
    onBlur?.(event);
  }

  return (
    <Popover open={isOpen} onOpenChange={(open) => setIsTyping(open)}>
      <PopoverAnchor asChild>
        <Input
          {...input}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={isOpen ? optionId(active) : undefined}
          autoComplete="off"
          data-slot="combobox"
          data-combobox={listId}
          value={value}
          onChange={onType}
          onKeyDown={onKey}
          onBlur={onLeave}
          className={className}
        />
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-44 p-1"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(`[data-combobox="${listId}"]`)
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
