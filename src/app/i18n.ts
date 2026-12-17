import { en as shellEn } from "@/app/shell/messages/en";
import { pt as shellPt } from "@/app/shell/messages/pt";
import { en as accountEn } from "@/features/account/messages/en";
import { pt as accountPt } from "@/features/account/messages/pt";
import { en as cellarEn } from "@/features/cellar/messages/en";
import { en as listingEn } from "@/features/cellar/messages/listing/en";
import { pt as listingPt } from "@/features/cellar/messages/listing/pt";
import { pt as cellarPt } from "@/features/cellar/messages/pt";
import { en as identityEn } from "@/features/identity/messages/en";
import { pt as identityPt } from "@/features/identity/messages/pt";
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
