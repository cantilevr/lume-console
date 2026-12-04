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
} satisfies Record<keyof typeof pt, string>;
