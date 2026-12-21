import { Check, Copy } from "lucide-react";
import { useId } from "react";
import { Field, FieldLabel } from "@/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/ui/input-group";
import { useCopied } from "@/ui/use-copied";

type Props = {
  label: string;
  value: string;
  copyLabel: string;
  copiedLabel: string;
};

function CopyableField({ label, value, copyLabel, copiedLabel }: Props) {
  const id = useId();
  const { isCopied, copy } = useCopied(value);

  return (
    <Field data-slot="copyable-field">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput id={id} readOnly value={value} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={() => void copy()}>
            {isCopied ? <Check /> : <Copy />}
            {isCopied ? copiedLabel : copyLabel}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}

export { CopyableField };
