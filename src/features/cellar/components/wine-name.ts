import type { Wine } from "@/features/cellar/api/use-wines";
import type { Language } from "@/platform/i18n/language";

export function wineName(wine: Wine, accountLanguages: Language[], language: Language) {
  const [main] = accountLanguages;
  const readIn = accountLanguages.includes(language) ? [language, main] : [main];
  return readIn.map((each) => wine.name?.[each]).find(Boolean) ?? null;
}

export function wineTitle(wine: Wine, accountLanguages: Language[], language: Language) {
  const parts = [wine.producer, wineName(wine, accountLanguages, language), wine.vintage];
  return parts.filter(Boolean).join(" ") || null;
}
