import { clientCodes, refusalCodes } from "@cantilevr/lume-api-client";
import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { changeLanguage } from "@/platform/i18n/language";
import { textFor } from "@/platform/i18n/text-for";

const codes = [...refusalCodes, ...clientCodes];

const cases = codes.flatMap((code) => [
  { code, language: "pt" as const },
  { code, language: "en" as const },
]);

describe("every code the client lists", () => {
  it.each(cases)("$code has a sentence in $language", async ({ code, language }) => {
    // given
    await changeLanguage(language);

    // when
    const text = textFor({ code });

    // then
    expect(text).not.toBe(i18next.t("noSentence", { ns: "platform" }));
    expect(text).not.toBe(code);
  });
});
