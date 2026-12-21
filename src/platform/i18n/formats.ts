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

const day: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };

export function formattedDate(isoDate: string, language: Language) {
  return new Intl.DateTimeFormat(localeOf(language), day).format(new Date(isoDate));
}

export function formattedDateTime(isoDate: string, language: Language) {
  return new Intl.DateTimeFormat(localeOf(language), {
    ...day,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(isoDate));
}
