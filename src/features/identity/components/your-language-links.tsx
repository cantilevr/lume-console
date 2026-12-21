import { useTranslation } from "react-i18next";
import { useChangeMyLanguage } from "@/features/identity/api/use-change-my-language";
import type { Language } from "@/platform/i18n/language";
import { ChoiceLinks } from "@/ui/choice-links";

export function YourLanguageLinks() {
  const { t, i18n } = useTranslation("platform");
  const changeLanguage = useChangeMyLanguage();

  return (
    <ChoiceLinks
      label={t("language")}
      current={i18n.resolvedLanguage as Language}
      onChoose={(language) => void changeLanguage.run(language)}
      choices={[
        { value: "pt", label: t("pt"), lang: "pt-PT" },
        { value: "en", label: t("en"), lang: "en-GB" },
      ]}
    />
  );
}
