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
  "listing.photo.wrong_type": "Use a PNG, JPEG or WebP file.",
  "listing.photo.too_large": "Up to 5 MB. This file is {{size}} MB.",
  "listing.photo.not_uploaded": "Couldn't upload the photo. Try again.",
} satisfies Record<keyof typeof pt, string>;
