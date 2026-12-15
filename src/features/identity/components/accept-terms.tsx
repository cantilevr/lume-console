import { Trans, useTranslation } from "react-i18next";
import type { Language } from "@/platform/i18n/language";
import { legalUrl } from "@/platform/i18n/legal-url";
import { NewTabLink } from "@/ui/new-tab-link";

export function AcceptTerms() {
  const { t, i18n } = useTranslation("identity");
  const language = i18n.resolvedLanguage as Language;

  return (
    <Trans
      t={t}
      i18nKey="acceptTerms"
      components={{
        terms: <NewTabLink href={legalUrl("terms", language)} />,
        dpa: <NewTabLink href={legalUrl("data-processing-agreement", language)} />,
        privacy: <NewTabLink href={legalUrl("privacy", language)} />,
      }}
    />
  );
}
