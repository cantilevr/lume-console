import type { Language } from "@cantilevr/lume-api-client";
import i18next, { type Resource } from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

export type { Language };

export const everyLanguage: Language[] = ["pt", "en"];

const STORAGE_KEY = "lume.language";

const htmlLang: Record<Language, string> = { pt: "pt-PT", en: "en-GB" };

export function startI18n(resources: Resource) {
  i18next.on("languageChanged", setHtmlLang);
  void i18next
    .use(browserLanguageDetector())
    .use(initReactI18next)
    .init({
      resources,
      supportedLngs: everyLanguage,
      fallbackLng: "pt",
      defaultNS: "platform",
      keySeparator: false,
      interpolation: { escapeValue: false },
      initAsync: false,
      detection: {
        order: ["localStorage", "firstSupported"],
        lookupLocalStorage: STORAGE_KEY,
        caches: [],
      },
    });
  pluraliseAsSpoken();
}

export async function changeLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language);
  if (i18next.resolvedLanguage === language) return;
  await i18next.changeLanguage(language);
}

export function localeOf(language: Language) {
  return htmlLang[language];
}

export function firstSupported(preferred: readonly string[]) {
  return preferred.map((tag) => tag.split("-")[0].toLowerCase()).find(isLanguage);
}

function isLanguage(code: string): code is Language {
  return everyLanguage.some((language) => language === code);
}

function browserLanguageDetector() {
  const detector = new LanguageDetector();
  detector.addDetector({
    name: "firstSupported",
    lookup: () => firstSupported(navigator.languages),
  });
  return detector;
}

type PluralResolver = {
  getRule: (code: string, options?: object) => Intl.PluralRules | undefined;
};

function pluraliseAsSpoken() {
  const resolver = i18next.services.pluralResolver as PluralResolver;
  const ruleOf = resolver.getRule.bind(resolver);
  resolver.getRule = (code, options) =>
    ruleOf(code in htmlLang ? localeOf(code as Language) : code, options);
}

function setHtmlLang() {
  document.documentElement.lang = htmlLang[i18next.resolvedLanguage as Language];
}
