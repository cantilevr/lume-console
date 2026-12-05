import type { pt } from "./pt";

export const en = {
  yourAccounts: "Your accounts",
  chooseAccount: "Choose an account",
  chooseAccountHint:
    "You're in more than one account. You can switch at any time, from the top of the menu.",
  noAccountTitle: "You're not in any account yet",
  noAccountBody: "When someone gives you access to an account, it shows up here.",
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
} satisfies Record<keyof typeof pt, string>;
