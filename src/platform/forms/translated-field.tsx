import { useId } from "react";
import { type FieldError, type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { Input } from "@/ui/input";
import { Textarea } from "@/ui/textarea";

type Texts = Partial<Record<string, string>>;

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  languages: Language[];
  description?: string;
  isMultiline?: boolean;
  placeholder?: string;
  isLabelHidden?: boolean;
};

export function TranslatedField<Values extends FieldValues>({
  form,
  name,
  label,
  languages,
  description,
  isMultiline = false,
  placeholder,
  isLabelHidden,
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const [language] = languages;
  const texts = (field.value ?? null) as Texts | null;
  const error = errorIn(fieldState.error, language);
  const Control = isMultiline ? Textarea : Input;

  function onChange(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    field.onChange(withText(texts, language, event.target.value));
  }

  return (
    <FieldFrame
      id={id}
      label={label}
      error={error}
      description={description}
      isLabelHidden={isLabelHidden}
    >
      <Control
        ref={field.ref}
        name={field.name}
        id={id}
        value={texts?.[language] ?? ""}
        placeholder={placeholder}
        onChange={onChange}
        onBlur={field.onBlur}
        readOnly={form.isSaving}
        {...describedBy(id, error, description)}
      />
    </FieldFrame>
  );
}

function withText(texts: Texts | null, language: Language, text: string): Texts | null {
  const others = Object.fromEntries(
    Object.entries(texts ?? {}).filter(([key]) => key !== language),
  );
  const next = text === "" ? others : { ...others, [language]: text };
  return Object.keys(next).length === 0 ? null : next;
}

function errorIn(error: FieldError | undefined, language: Language) {
  const byLanguage = (error ?? {}) as Partial<Record<string, FieldError>>;
  const other = Object.values(byLanguage).find((each) => typeof each?.message === "string");
  return byLanguage[language]?.message ?? error?.message ?? other?.message;
}
