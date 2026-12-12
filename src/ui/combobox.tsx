import { Input } from "@/ui/input";
import { Suggestions } from "@/ui/suggestions";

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
  onKeyDown,
  onBlur,
  ...input
}: Props) {
  return (
    <Suggestions
      label={label}
      suggestions={suggestions}
      onPick={onPick}
      isReadOnly={input.readOnly === true}
    >
      {(control) => (
        <Input
          {...input}
          {...control.input}
          data-slot="combobox"
          value={value}
          onChange={(event) => {
            control.onType();
            onValueChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (!control.onKey(event)) onKeyDown?.(event);
          }}
          onBlur={(event) => {
            control.onLeave();
            onBlur?.(event);
          }}
        />
      )}
    </Suggestions>
  );
}
