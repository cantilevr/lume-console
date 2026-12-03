import { en as identityEn } from "@/features/identity/locales/en";
import { pt as identityPt } from "@/features/identity/locales/pt";
import { startI18n } from "@/platform/i18n/language";
import { en as platformEn } from "@/platform/i18n/locales/en";
import { pt as platformPt } from "@/platform/i18n/locales/pt";

const resources = {
  pt: { platform: platformPt, identity: identityPt },
  en: { platform: platformEn, identity: identityEn },
};

export function startLanguage() {
  startI18n(resources);
}

declare module "i18next" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only an interface
  interface CustomTypeOptions {
    defaultNS: "platform";
    keySeparator: false;
    resources: typeof resources.pt;
  }
}
