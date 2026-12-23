import { useTranslation } from "react-i18next";
import type { Language } from "@/platform/i18n/language";
import { ConfirmDialogLine } from "@/ui/confirm-dialog";

type Props = {
  count: number | null;
  language: Language;
};

export function WinesDrafted({ count, language }: Props) {
  const { t } = useTranslation("cellar");
  const { t: tPlatform } = useTranslation("platform");
  if (count === 0) return null;
  const name = tPlatform(language);

  return (
    <ConfirmDialogLine>
      {count === null
        ? t("winesDraftedUncounted", { language: name })
        : t("wineDrafted", { count, language: name })}
    </ConfirmDialogLine>
  );
}
