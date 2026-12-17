/** A text in each of the account's languages, by language: `{ pt: "Tinto", en: "Red" }`. */
export type TranslatedText = Record<string, string> | null;

export type WineStatus = "DRAFT" | "PUBLISHED";

/** How many of the account's wines are published, and how many are drafts, as the home's card shows them. */
export type WineCounts =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; published: number; drafts: number };

/** An amount in cents. */
export type Money = {
  cents: number;
  currency: "EUR";
};

/** A format a wine is sold in, and its price: a bottle of 750 ml, a case of 6. */
export type Offer = {
  id: string;
  label: TranslatedText;
  price: Money;
  units: number;
  volumeMl: number;
};

/** A wine, as its pages show it. */
export type Wine = {
  id: string;
  producer: string | null;
  name: TranslatedText;
  region: string | null;
  grapes: string[];
  vintage: number | null;
  /** In tenths of a percent: 135 is 13.5%. */
  alcohol: number | null;
  notes: TranslatedText;
  offers: Offer[];
  photoUrl: string | null;
  sheetUrl: string | null;
  status: WineStatus;
  /** The fields a draft still needs before it can be published, by their codes. */
  missing: string[];
  version: number;
};

/** The filters on the wines' list: a field left out isn't filtered on. */
export type WineFilterValues = {
  status?: WineStatus;
  producer?: string;
  region?: string;
  grape?: string;
};

/** A format, as adding a wine sends it. */
export type NewOffer = {
  label?: TranslatedText;
  price: Money;
  units: number;
  volumeMl: number;
};

/** What adding a wine sends. */
export type NewWine = {
  producer?: string | null;
  name?: TranslatedText;
  region?: string | null;
  grapes: string[];
  vintage?: number | null;
  alcohol?: number | null;
  notes?: TranslatedText;
  offers: NewOffer[];
};

/** A format, as changing a wine sends it: one with no id is new. */
export type OfferChange = NewOffer & {
  id?: string | null;
};

/** What changing a wine sends: the whole wine, as the form holds it. */
export type WineChange = Omit<NewWine, "offers"> & {
  offers: OfferChange[];
  version: number;
};
