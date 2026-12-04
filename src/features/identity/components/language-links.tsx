import { useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { changeLanguage, type Language } from "@/platform/i18n/language";
import { ChoiceLinks } from "@/ui/choice-links";

export function LanguageLinks() {
  const { t, i18n } = useTranslation("platform");
  const router = useRouter();

  async function onChoose(language: Language) {
    await changeLanguage(language);
    await router.invalidate();
  }

  return (
    <ChoiceLinks
      label={t("language")}
      current={i18n.resolvedLanguage as Language}
      onChoose={onChoose}
      choices={[
        { value: "pt", label: t("pt"), lang: "pt-PT" },
        { value: "en", label: t("en"), lang: "en-GB" },
      ]}
    />
  );
}
