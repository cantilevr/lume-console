import { useId, useState } from "react";
import {
  type FieldError,
  type FieldValues,
  type Path,
  useController,
  useFormState,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { Input } from "@/ui/input";
import { LanguageSwitch } from "@/ui/language-switch";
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
  const { control } = form.methods;
  const { field, fieldState } = useController({ control, name });
  const language = useShownLanguage(languages, fieldState.error, useFormState({ control }));
  const texts = (field.value ?? null) as Texts | null;
  const error = errorIn(fieldState.error, language.shown, languages);
  const Control = isMultiline ? Textarea : Input;

  function onChange(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    field.onChange(withText(texts, language.shown, event.target.value));
  }

  return (
    <FieldFrame
      id={id}
      label={label}
      error={error}
      description={description}
      isLabelHidden={isLabelHidden}
      aside={
        languages.length > 1 && (
          <TextLanguages
            field={label}
            languages={languages}
            shown={language.shown}
            onShow={language.show}
            texts={texts}
            error={fieldState.error}
          />
        )
      }
    >
      <Control
        ref={field.ref}
        name={field.name}
        id={id}
        value={texts?.[language.shown] ?? ""}
        placeholder={placeholder}
        onChange={onChange}
        onBlur={field.onBlur}
        readOnly={form.isSaving}
        {...describedBy(id, error, description)}
      />
    </FieldFrame>
  );
}

type TextLanguagesProps = {
  field: string;
  languages: Language[];
  shown: Language;
  onShow: (language: Language) => void;
  texts: Texts | null;
  error: FieldError | undefined;
};

function TextLanguages({ field, languages, shown, onShow, texts, error }: TextLanguagesProps) {
  const { t } = useTranslation("platform");
  const code = { pt: t("languagePt"), en: t("languageEn") };

  function choiceOf(language: Language) {
    const mark = languageErrorIn(error, language)
      ? "error"
      : texts?.[language]?.trim()
        ? "text"
        : undefined;
    const name = t(language);
    const label =
      mark === "error"
        ? t("languageHasError", { language: name })
        : mark === "text"
          ? t("languageHasText", { language: name })
          : name;
    return { value: language, code: code[language], label, mark } as const;
  }

  return (
    <LanguageSwitch
      label={t("languageOf", { field })}
      value={shown}
      onValueChange={(language) => onShow(language as Language)}
      choices={languages.map(choiceOf)}
    />
  );
}

// The main language shows first. Once a Save is refused, the field shows the language of its first
// error, in the account's order, so a refusal in English isn't hidden behind Portuguese; typing or
// leaving the field never moves it.
function useShownLanguage(
  languages: Language[],
  error: FieldError | undefined,
  { isSubmitting }: { isSubmitting: boolean },
) {
  const [chosen, setChosen] = useState(languages[0]);
  const [wasSubmitting, setWasSubmitting] = useState(isSubmitting);
  if (wasSubmitting !== isSubmitting) {
    setWasSubmitting(isSubmitting);
    const refused = languages.find((language) => languageErrorIn(error, language));
    if (!isSubmitting && refused) setChosen(refused);
  }
  return {
    shown: languages.includes(chosen) ? chosen : languages[0],
    show: setChosen,
  };
}

/** The texts in these languages alone, so a removed language's is never sent; `null` once none is left. */
export function textsIn<None extends null | undefined>(
  texts: Record<string, string> | None,
  languages: Language[],
): Record<string, string> | None | null {
  if (texts === null || texts === undefined) return texts;
  const kept = Object.entries(texts).filter(([language]) =>
    languages.includes(language as Language),
  );
  return kept.length === 0 ? null : Object.fromEntries(kept);
}

function withText(texts: Texts | null, language: Language, text: string): Texts | null {
  const others = Object.fromEntries(
    Object.entries(texts ?? {}).filter(([key]) => key !== language),
  );
  const next = text === "" ? others : { ...others, [language]: text };
  return Object.keys(next).length === 0 ? null : next;
}

function byLanguageOf(error: FieldError | undefined) {
  return (error ?? {}) as Partial<Record<string, FieldError>>;
}

function languageErrorIn(error: FieldError | undefined, language: Language) {
  return byLanguageOf(error)[language]?.message;
}

// The other language's error is marked on its switch, not shown under this one's text. One in a
// language the account no longer has shows here, since nothing else would show it.
function errorIn(error: FieldError | undefined, shown: Language, languages: Language[]) {
  const byLanguage = byLanguageOf(error);
  const removed = Object.entries(byLanguage).find(
    ([language, each]) =>
      !languages.includes(language as Language) && typeof each?.message === "string",
  );
  return byLanguage[shown]?.message ?? error?.message ?? removed?.[1]?.message;
}
