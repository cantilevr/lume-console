import { type Language, localeOf } from "@/platform/i18n/language";

export type NumberText = { isNumber: true; value: number | null } | { isNumber: false };

export function numberIn(text: string, decimals: number): NumberText {
  const trimmed = text.trim();
  if (trimmed === "") return { isNumber: true, value: null };

  const match = /^(-?)(\d*)(?:[.,](\d*))?$/.exec(trimmed);
  if (!match || `${match[2]}${match[3] ?? ""}` === "") return { isNumber: false };
  const [, sign, whole, fraction = ""] = match;
  if (fraction.length > decimals) return { isNumber: false };

  const units = Number(`${whole || "0"}${fraction.padEnd(decimals, "0")}`);
  return { isNumber: true, value: sign ? -units : units };
}

export function textOf(value: number, decimals: number, language: Language, isFixed = false) {
  return new Intl.NumberFormat(localeOf(language), {
    minimumFractionDigits: isFixed ? decimals : 0,
    maximumFractionDigits: decimals,
    useGrouping: false,
  }).format(value / 10 ** decimals);
}
