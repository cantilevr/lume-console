export type TranslatedText = Record<string, string> | null;

export type WineStatus = "DRAFT" | "PUBLISHED";

export type WineCounts =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; published: number; drafts: number };

export type Money = {
  cents: number;
  currency: "EUR";
};

export type Offer = {
  price: Money;
  units: number;
  volumeMl: number;
};

export type Wine = {
  id: string;
  producer: string | null;
  name: TranslatedText;
  region: string | null;
  grapes: string[];
  vintage: number | null;
  // In tenths of a percent: 135 is 13.5%.
  alcohol: number | null;
  notes: TranslatedText;
  offers: Offer[];
  photoUrl: string | null;
  sheetUrl: string | null;
  status: WineStatus;
  // The codes of the fields a draft still needs before it can be published.
  missing: string[];
  version: number;
};

export type WineFilterValues = {
  status?: WineStatus;
  producer?: string;
  region?: string;
  grape?: string;
};

export type NewWine = {
  producer?: string | null;
  name?: TranslatedText;
  region?: string | null;
  grapes: string[];
  vintage?: number | null;
  alcohol?: number | null;
  notes?: TranslatedText;
  offers: Offer[];
};

export type WineChange = NewWine & {
  version: number;
};
