import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { missingText } from "@/features/cellar/model/missing-text";
import type { Wine } from "@/features/cellar/model/wine";
import type { Language } from "@/platform/i18n/language";
import { Alert, AlertDescription, AlertTitle } from "@/ui/alert";

type Props = {
  wine: Wine;
};

export function MissingAlert({ wine }: Props) {
  const { t, i18n } = useTranslation("cellar");
  if (wine.status !== "DRAFT" || wine.missing.length === 0) return null;
  const fields = missingText(wine.missing, t, i18n.resolvedLanguage as Language);

  return (
    <Alert>
      <CircleAlert />
      <AlertTitle>{t("missingTitle")}</AlertTitle>
      <AlertDescription>{t("missingBody", { fields })}</AlertDescription>
    </Alert>
  );
}
