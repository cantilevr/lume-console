import type { TFunction } from "i18next";
import type { Offer, Wine } from "@/features/cellar/api/use-wines";
import { formattedMoney, formattedNumber } from "@/platform/i18n/formats";
import type { Language } from "@/platform/i18n/language";

export function winePrice(wine: Wine, language: Language, t: TFunction<"cellar">) {
  const offer = cheapestOf(wine.offers);
  if (!offer) return null;
  return t("priceWithSize", {
    price: formattedMoney(offer.price, language),
    size: sizeOf(offer, language, t),
  });
}

export function offerText(offer: Offer, language: Language, t: TFunction<"cellar">) {
  return t("sizeWithPrice", {
    size: sizeOf(offer, language, t),
    price: formattedMoney(offer.price, language),
  });
}

function cheapestOf(offers: Offer[]) {
  return offers.reduce<Offer | null>(
    (cheapest, offer) => (cheapest && cheapest.price.cents <= offer.price.cents ? cheapest : offer),
    null,
  );
}

function sizeOf(offer: Offer, language: Language, t: TFunction<"cellar">) {
  const volume = volumeOf(offer.volumeMl, language);
  return offer.units > 1 ? t("sizeWithUnits", { units: offer.units, size: volume }) : volume;
}

function volumeOf(ml: number, language: Language) {
  return ml >= 1000
    ? `${formattedNumber(ml / 1000, language)} l`
    : `${formattedNumber(ml, language)} ml`;
}
