import type { Money } from "@cantilevr/lume-api-client";
import { useId } from "react";
import { type FieldError, type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import { numberError, NumberInput } from "./number-field";
import type { LumeFormState } from "./use-lume-form";
import { type NumberValue, useNumberText } from "./use-number-text";

const CENTS_DECIMALS = 2;

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  invalidText: string;
  requiredText: string;
  description?: string;
  alsoDescribedBy?: string;
  isLabelHidden?: boolean;
};

export function MoneyField<Values extends FieldValues>({
  form,
  name,
  label,
  invalidText,
  requiredText,
  description,
  alsoDescribedBy,
  isLabelHidden,
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const cents = centsOf(field.value as Money | string | null | undefined);
  const { shown, onChange } = useNumberText(
    cents,
    CENTS_DECIMALS,
    (value) => field.onChange(moneyOf(value)),
    true,
  );
  const error =
    fieldState.error && numberError(cents, messageIn(fieldState.error), invalidText, requiredText);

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
        suffix="€"
        alsoDescribedBy={alsoDescribedBy}
      />
    </FieldFrame>
  );
}

function centsOf(value: Money | string | null | undefined): NumberValue {
  if (typeof value === "string") return value;
  return value?.cents ?? null;
}

function moneyOf(value: NumberValue): Money | string | null {
  return typeof value === "number" ? { cents: value, currency: "EUR" } : value;
}

function messageIn(error: FieldError) {
  const cents = (error as unknown as { cents?: FieldError }).cents;
  return error.message ?? cents?.message;
}
