import { useId, useState } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { describedBy, FieldFrame } from "./field-frame";
import { numberIn, textOf } from "./number-text";
import type { LumeFormState } from "./use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/ui/input-group";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  decimals: number;
  invalidText: string;
  description?: string;
  suffix?: string;
};

export function NumberField<Values extends FieldValues>({
  form,
  name,
  label,
  decimals,
  invalidText,
  description,
  suffix,
}: Props<Values>) {
  const id = useId();
  const { i18n } = useTranslation();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const [typed, setTyped] = useState<string | null>(null);
  const value: unknown = field.value;
  const isText = typeof value === "string";
  const shown =
    typed !== null && isShowing(typed, value, decimals)
      ? typed
      : shownOf(value, decimals, i18n.resolvedLanguage as Language);
  const error = fieldState.error && (isText ? invalidText : fieldState.error.message);

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const text = event.target.value;
    const number = numberIn(text, decimals);
    setTyped(text);
    field.onChange(number.isNumber ? number.value : text);
  }

  return (
    <FieldFrame id={id} label={label} error={error} description={description}>
      <InputGroup>
        <InputGroupInput
          ref={field.ref}
          name={field.name}
          id={id}
          inputMode="decimal"
          value={shown}
          onChange={onChange}
          onBlur={field.onBlur}
          readOnly={form.isSaving}
          {...withSuffix(describedBy(id, error, description), suffix && `${id}-suffix`)}
        />
        {suffix && (
          <InputGroupAddon align="inline-end">
            <InputGroupText id={`${id}-suffix`}>{suffix}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
    </FieldFrame>
  );
}

function withSuffix(described: ReturnType<typeof describedBy>, suffixId: string | undefined) {
  const ids = [described["aria-describedby"], suffixId].filter(Boolean).join(" ");
  return { ...described, "aria-describedby": ids || undefined };
}

function isShowing(typed: string, value: unknown, decimals: number) {
  const number = numberIn(typed, decimals);
  return number.isNumber ? number.value === (value ?? null) : typed === value;
}

function shownOf(value: unknown, decimals: number, language: Language) {
  if (typeof value === "number") return textOf(value, decimals, language);
  if (typeof value === "string") return value;
  return "";
}
