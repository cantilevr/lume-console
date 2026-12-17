import type { Language } from "@/platform/i18n/language";

/** You, signed in: your language is Console's. */
export type Me = {
  id: string;
  email: string;
  name: string;
  language: Language;
};
