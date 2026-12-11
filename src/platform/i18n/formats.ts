import type { Money } from "@cantilevr/lume-api-client";
import { type Language, localeOf } from "./language";

export function formattedMoney(money: Money, language: Language) {
  return new Intl.NumberFormat(localeOf(language), {
    style: "currency",
    currency: money.currency,
  }).format(money.cents / 100);
}

export function formattedNumber(value: number, language: Language) {
  return new Intl.NumberFormat(localeOf(language)).format(value);
}

export function formattedPercent(value: number, language: Language) {
  return new Intl.NumberFormat(localeOf(language), {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value / 100);
}
