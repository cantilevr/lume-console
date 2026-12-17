import { useTranslation } from "react-i18next";
import { offerText } from "./wine-price";
import { useAccount } from "@/features/account";
import type { Wine } from "@/features/cellar/model/wine";
import { translatedIn } from "@/features/cellar/model/wine-name";
import { formattedPercent } from "@/platform/i18n/formats";
import type { Language } from "@/platform/i18n/language";
import { DescriptionItem, DescriptionLines, DescriptionList } from "@/ui/description-list";

type Props = {
  accountId: string;
  wine: Wine;
};

export function WineDetails({ accountId, wine }: Props) {
  const { t, i18n } = useTranslation("cellar");
  const { languages } = useAccount(accountId);
  const language = i18n.resolvedLanguage as Language;
  const translated = (text: Wine["name"]) => translatedIn(text, languages, language);

  const values: [term: string, value: React.ReactNode][] = [
    [t("producer"), wine.producer],
    [t("name"), translated(wine.name)],
    [t("region"), wine.region],
    [t("grapes"), wine.grapes.join(", ") || null],
    [t("vintage"), wine.vintage],
    [t("alcohol"), wine.alcohol === null ? null : formattedPercent(wine.alcohol / 10, language)],
    [t("notes"), translated(wine.notes)],
    [
      t("formats"),
      wine.offers.length === 0 ? null : (
        <DescriptionLines lines={wine.offers.map((offer) => offerText(offer, language, t))} />
      ),
    ],
  ];

  return (
    <DescriptionList>
      {values.map(([term, value]) => (
        <DescriptionItem key={term} term={term} isPlaceholder={value === null}>
          {value ?? t("notSet")}
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}
