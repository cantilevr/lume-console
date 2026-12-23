import type { Language } from "@/platform/i18n/language";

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

export type Account = {
  id: string;
  name: string;
  address: string | null;
  logoUrl: string | null;
  // In international form, `+351912345678`.
  whatsapp: string | null;
  // The main one first.
  languages: Language[];
  products: Product[];
  version: number;
};

export type AccountDetailsChange = {
  // A field left out isn't changed.
  name?: string;
  whatsapp?: string | null;
  version: number;
};

export type LanguagesChange = {
  // All of them, the main one first.
  languages: Language[];
  version: number;
};

export type AddressClaim = {
  address: string;
};
