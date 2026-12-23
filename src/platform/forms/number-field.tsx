import { useId } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
import { type NumberValue, useNumberText } from "./use-number-text";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/ui/input-group";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  decimals: number;
  invalidText: string;
  requiredText?: string;
  description?: string;
  prefix?: string;
  suffix?: string;
  isLabelHidden?: boolean;
};

export function NumberField<Values extends FieldValues>({
  form,
  name,
  label,
  decimals,
  invalidText,
  requiredText,
  description,
  prefix,
  suffix,
  isLabelHidden,
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const value = (field.value ?? null) as NumberValue;
  const { shown, onChange } = useNumberText(value, decimals, field.onChange);
  const error =
    fieldState.error && numberError(value, fieldState.error.message, invalidText, requiredText);

  return (
    <FieldFrame
      id={id}
      label={label}
      error={error}
      description={description}
      isLabelHidden={isLabelHidden}
    >
      <NumberInput
        id={id}
        input={{
          ref: field.ref,
          name: field.name,
          value: shown,
          onChange,
          onBlur: field.onBlur,
          readOnly: form.isSaving,
        }}
        described={describedBy(id, error, description)}
        prefix={prefix}
        suffix={suffix}
      />
    </FieldFrame>
  );
}

export function numberError(
  value: NumberValue,
  message: string | undefined,
  invalidText: string,
  requiredText?: string,
) {
  if (typeof value === "string") return invalidText;
  if (value === null && requiredText) return requiredText;
  return message;
}

type InputProps = {
  id: string;
  input: React.ComponentProps<typeof InputGroupInput>;
  described: ReturnType<typeof describedBy>;
  prefix?: string;
  suffix?: string;
  alsoDescribedBy?: string;
};

export function NumberInput({ id, input, described, prefix, suffix, alsoDescribedBy }: InputProps) {
  const affixes = [prefix && `${id}-prefix`, suffix && `${id}-suffix`, alsoDescribedBy].filter(
    Boolean,
  );
  const ids = [described["aria-describedby"], ...affixes].filter(Boolean).join(" ");

  return (
    <InputGroup>
      {prefix && (
        <InputGroupAddon align="inline-start">
          <InputGroupText id={`${id}-prefix`}>{prefix}</InputGroupText>
        </InputGroupAddon>
      )}
      <InputGroupInput
        {...input}
        id={id}
        inputMode="decimal"
        {...described}
        aria-describedby={ids || undefined}
      />
      {suffix && (
        <InputGroupAddon align="inline-end">
          <InputGroupText id={`${id}-suffix`}>{suffix}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
