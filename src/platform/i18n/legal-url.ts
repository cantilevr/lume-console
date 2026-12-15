import type { Language } from "./language";

export type LegalText = "terms" | "privacy" | "data-processing-agreement";

export function legalUrl(text: LegalText, language: Language) {
  return `https://lumeserve.com/${language}/${text}`;
}
