import type { pt } from "./pt";

export const en = {
  yourAccounts: "Your accounts",
  chooseAccount: "Choose an account",
  chooseAccountHint:
    "You're in more than one account. You can switch at any time, from the top of the menu.",
  noAccountTitle: "You're not in any account yet",
  noAccountBody: "When someone gives you access to an account, it shows up here.",
  signOut: "Sign out",
  home: "Home",
  editDetails: "Edit details",
  whatsapp: "WhatsApp",
  products: "Products",
  notSet: "Not set",
  noProducts: "No products on yet",
  detailsTitle: "Details",
  detailsHint: "The name, logo and contact your customers see.",
  name: "Name",
  whatsappHint: "In international form, such as +351 912 345 678.",
  "account.name.too_long": "Up to {{max}} characters.",
  "account.name.required": "Enter the account's name.",
  "account.whatsapp.invalid": "Enter the number in international form, starting with +.",
  logo: "Logo",
  logoHint: "PNG, JPEG or WebP, up to 2 MB.",
  uploadLogo: "Upload a logo",
  change: "Change",
  remove: "Remove",
  "account.logo.wrong_type": "Use a PNG, JPEG or WebP file.",
  "account.logo.too_large":
    "Up to 2 MB. This file is {{size, number(minimumFractionDigits: 1)}} MB.",
  logoFailed: "Couldn't upload the logo. Try again.",
  "account.logo.not_uploaded": "Couldn't upload the logo. Try again.",
  logoRemoveFailed: "Couldn't remove the logo. Try again.",
  removeLogoTitle: "Remove the logo?",
  removeLogoBody: "The account's initials are shown in its place.",
  cancel: "Cancel",
  languages: "Languages",
  languagesHint:
    "The languages your wines' names and notes are written in. With two, buyers choose.",
  mainLanguage: "Main language",
  mainLanguageHint:
    "Shown when a text isn't in the buyer's language, and the one buyers' carts are sent in.",
  removeLanguageTitle: "Remove {{language}}?",
  removeLanguageBody:
    "Texts in {{language}} are kept, hidden. Adding {{language}} back shows them again.",
} satisfies Record<keyof typeof pt, string>;
