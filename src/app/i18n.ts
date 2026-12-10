import { en as shellEn } from "@/app/shell/locales/en";
import { pt as shellPt } from "@/app/shell/locales/pt";
import { en as accountEn } from "@/features/account/locales/en";
import { pt as accountPt } from "@/features/account/locales/pt";
import { en as cellarEn } from "@/features/cellar/locales/en";
import { en as listingEn } from "@/features/cellar/locales/listing/en";
import { pt as listingPt } from "@/features/cellar/locales/listing/pt";
import { pt as cellarPt } from "@/features/cellar/locales/pt";
import { en as identityEn } from "@/features/identity/locales/en";
import { pt as identityPt } from "@/features/identity/locales/pt";
import { startI18n } from "@/platform/i18n/language";
import { en as platformEn } from "@/platform/i18n/locales/en";
import { pt as platformPt } from "@/platform/i18n/locales/pt";

const resources = {
  pt: {
    platform: platformPt,
    identity: identityPt,
    account: accountPt,
    cellar: cellarPt,
    listing: listingPt,
    shell: shellPt,
  },
  en: {
    platform: platformEn,
    identity: identityEn,
    account: accountEn,
    cellar: cellarEn,
    listing: listingEn,
    shell: shellEn,
  },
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
