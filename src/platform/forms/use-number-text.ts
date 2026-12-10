import { useState } from "react";
import { useTranslation } from "react-i18next";
import { numberIn, textOf } from "./number-text";
import type { Language } from "@/platform/i18n/language";

export type NumberValue = number | string | null;

export function useNumberText(
  value: NumberValue,
  decimals: number,
  onValue: (value: NumberValue) => void,
  isFixed = false,
) {
  const { i18n } = useTranslation();
  const [typed, setTyped] = useState<string | null>(null);
  const shown =
    typed !== null && isShowing(typed, value, decimals)
      ? typed
      : shownOf(value, decimals, i18n.resolvedLanguage as Language, isFixed);

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const text = event.target.value;
    const number = numberIn(text, decimals);
    setTyped(text);
    onValue(number.isNumber ? number.value : text);
  }

  return { shown, onChange };
}

function isShowing(typed: string, value: NumberValue, decimals: number) {
  const number = numberIn(typed, decimals);
  return number.isNumber ? number.value === value : typed === value;
}

function shownOf(value: NumberValue, decimals: number, language: Language, isFixed: boolean) {
  if (typeof value === "number") return textOf(value, decimals, language, isFixed);
  if (typeof value === "string") return value;
  return "";
}
