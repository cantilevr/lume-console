import type { Language } from "@/platform/i18n/language";

/** A product an account can have on, by its key: `cellar` is Cellar, `menu` is Menu. */
export type Product =
  | "team"
  | "menu"
  | "cellar"
  | "floor"
  | "reservations"
  | "orders"
  | "kitchen"
  | "payments"
  | "invoicing"
  | "stock"
  | "crm"
  | "delivery"
  | "analytics"
  | "restaurant-apps";

/** An account, as its pages and the shell show it. */
export type Account = {
  id: string;
  name: string;
  /** The account's address on its link, `quinta-x`; none until it's claimed. */
  address: string | null;
  logoUrl: string | null;
  /** In international form, `+351912345678`; none means no contact. */
  whatsapp: string | null;
  /** The account's languages, the main one first. */
  languages: Language[];
  products: Product[];
  version: number;
};

/** What saving the details sends: a field left out isn't changed. */
export type AccountDetailsChange = {
  name?: string;
  whatsapp?: string | null;
  version: number;
};

/** What saving the languages sends: all of them, the main one first. */
export type LanguagesChange = {
  languages: Language[];
  version: number;
};

/** What claiming an address sends: the address the account's link ends in. */
export type AddressClaim = {
  address: string;
};
