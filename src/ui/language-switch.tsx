import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/ui/toggle-group";

export type LanguageChoice = {
  value: string;
  code: string;
  label: string;
  mark?: "text" | "error";
};

type Props = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  choices: LanguageChoice[];
};

function LanguageSwitch({ label, value, onValueChange, choices }: Props) {
  return (
    <ToggleGroup
      label={label}
      variant="outline"
      size="sm"
      spacing={0}
      value={value}
      onValueChange={onValueChange}
    >
      {choices.map((choice) => (
        <ToggleGroupItem
          key={choice.value}
          value={choice.value}
          aria-label={choice.label}
          data-mark={choice.mark}
          className={cn("px-2 text-xs", choice.mark === "error" && "text-destructive")}
        >
          {choice.code}
          {choice.mark && (
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                choice.mark === "error" ? "bg-destructive" : "bg-primary",
              )}
            />
          )}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export { LanguageSwitch };
