import { useId } from "react";
import { type FieldError as Refusal, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { LanguagesChange } from "@/features/account/api/use-change-languages";
import type { LumeFormState } from "@/platform/forms/use-lume-form";
import { everyLanguage, type Language } from "@/platform/i18n/language";
import { CheckboxOption } from "@/ui/checkbox";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/ui/field";
import { RadioGroup, RadioOption } from "@/ui/radio-group";

type Props = {
  form: LumeFormState<LanguagesChange>;
};

export function LanguagesField({ form }: Props) {
  const { t } = useTranslation("account");
  const { t: tPlatform } = useTranslation("platform");
  const { field, fieldState } = useController({ control: form.methods.control, name: "languages" });
  const languages = field.value;
  const error = messageOf(fieldState.error);
  const errorId = useId();
  const hintId = useId();

  function tick(language: Language, isTicked: boolean) {
    field.onChange(
      isTicked ? [...languages, language] : languages.filter((other) => other !== language),
    );
  }

  function choose(main: Language) {
    field.onChange([main, ...languages.filter((other) => other !== main)]);
  }

  return (
    <>
      <FieldSet>
        <FieldLegend variant="label">{t("languages")}</FieldLegend>
        {everyLanguage.map((language) => (
          <CheckboxOption
            key={language}
            ref={language === firstEnabled(languages) ? field.ref : undefined}
            label={tPlatform(language)}
            checked={languages.includes(language)}
            disabled={form.isSaving || isLastTicked(languages, language)}
            onCheckedChange={(checked) => tick(language, checked === true)}
            onBlur={field.onBlur}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        ))}
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </FieldSet>
      {languages.length > 1 && (
        <FieldSet>
          <FieldLegend variant="label">{t("mainLanguage")}</FieldLegend>
          <FieldDescription id={hintId}>{t("mainLanguageHint")}</FieldDescription>
          <RadioGroup
            value={languages[0]}
            onValueChange={(main) => choose(main as Language)}
            disabled={form.isSaving}
            aria-describedby={hintId}
          >
            {everyLanguage.map((language) => (
              <RadioOption key={language} value={language} label={tPlatform(language)} />
            ))}
          </RadioGroup>
        </FieldSet>
      )}
    </>
  );
}

function isLastTicked(languages: Language[], language: Language) {
  return languages.length === 1 && languages[0] === language;
}

function firstEnabled(languages: Language[]) {
  return everyLanguage.find((language) => !isLastTicked(languages, language));
}

function messageOf(error: Refusal | undefined) {
  if (!error) return undefined;
  const items = error as unknown as (Refusal | undefined)[];
  return error.message ?? items.find((item) => item?.message)?.message;
}
