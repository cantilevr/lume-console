import { clientCodes, refusalCodes } from "@cantilevr/lume-api-client";
import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { changeLanguage } from "@/platform/i18n/language";
import { textFor } from "@/platform/i18n/text-for";

const codes = [...refusalCodes, ...clientCodes];
const languages = ["pt", "en"] as const;

describe("every code the client lists", () => {
  it.each(codes)("%s has a sentence in Portuguese and English", async (code) => {
    for (const language of languages) {
      // given
      await changeLanguage(language);

      // when
      const text = textFor({ code });

      // then
      expect(text, language).not.toBe(i18next.t("noSentence", { ns: "platform" }));
      expect(text, language).not.toBe(code);
    }
  });
});
