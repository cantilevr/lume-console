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

// A field left out isn't changed.
export type AccountDetailsChange = {
  name?: string;
  whatsapp?: string | null;
  version: number;
};

// All of them, the main one first.
export type LanguagesChange = {
  languages: Language[];
  version: number;
};

export type AddressClaim = {
  address: string;
};
