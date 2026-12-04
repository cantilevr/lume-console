import { Fragment } from "react";
import { Button } from "@/ui/button";

type Choice<Value extends string> = {
  value: Value;
  label: string;
  lang?: string;
};

type Props<Value extends string> = {
  label: string;
  choices: Choice<Value>[];
  current: Value;
  onChoose: (value: Value) => void;
};

function ChoiceLinks<Value extends string>({ label, choices, current, onChoose }: Props<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="choice-links"
      className="flex items-center justify-center gap-1"
    >
      {choices.map((choice, index) => (
        <Fragment key={choice.value}>
          {index > 0 && <span aria-hidden>·</span>}
          {choice.value === current ? (
            <span lang={choice.lang} aria-current="true" className="px-2.5">
              {choice.label}
            </span>
          ) : (
            <Button
              type="button"
              variant="link"
              lang={choice.lang}
              className="text-muted-foreground"
              onClick={() => onChoose(choice.value)}
            >
              {choice.label}
            </Button>
          )}
        </Fragment>
      ))}
    </div>
  );
}

export { ChoiceLinks };
