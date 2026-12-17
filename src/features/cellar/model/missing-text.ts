import type { TFunction } from "i18next";
import { type Language, localeOf } from "@/platform/i18n/language";

type MissingKey = `missing.${"producer" | "alcohol" | "name" | "offers"}`;

export function missingText(missing: string[], t: TFunction<"cellar">, language: Language) {
  const names = missing.map((field) => t(`missing.${field}` as MissingKey));
  return new Intl.ListFormat(localeOf(language), { type: "conjunction" }).format(names);
}
