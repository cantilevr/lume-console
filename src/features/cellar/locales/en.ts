import type { pt } from "./pt";

export const en = {
  wines: "Wines",
  noWinesTitle: "No wines yet",
  noWinesBodyEarly: "Add your first wine.",
  "cellar.producer.too_long": "Up to {{max}} characters.",
  "cellar.region.too_long": "Up to {{max}} characters.",
  "cellar.grape.too_long": "Up to {{max}} characters.",
  "cellar.grape.required": "Enter the grape, or remove it.",
  "cellar.grapes.duplicate": "This grape is already listed.",
  "cellar.grapes.too_many": "Up to {{max}} grapes.",
  "cellar.vintage.invalid": "Enter a year from 1800 to next year.",
  "cellar.alcohol.invalid": "Enter a percentage from 0 to 25.",
  "cellar.wine.not_found": "This wine was removed.",
} satisfies Record<keyof typeof pt, string>;
