import type { pt } from "./pt";

export const en = {
  "listing.name.too_long": "Up to {{max}} characters.",
  "listing.label.too_long": "Up to {{max}} characters.",
  "listing.description.too_long": "Up to {{max}} characters.",
  "listing.language.unused": "This account no longer writes in {{language}}.",
  "listing.offers.too_many": "Up to {{max}} formats.",
  "listing.offer.duplicate": "This format is already listed.",
  "listing.offer.price_invalid": "Enter a price above zero.",
  "listing.offer.units_invalid": "Enter 1 or more.",
  "listing.quantity.invalid": "Enter the millilitres.",
  "listing.offer.not_found": "This format was removed by someone else. Load the latest.",
} satisfies Record<keyof typeof pt, string>;
