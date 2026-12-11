import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { missingText } from "@/features/cellar/components/missing-text";

const t = i18next.getFixedT(null, "cellar");

describe("missingText", () => {
  it("names each field missing, in the API's order, joined as the language joins a list", () => {
    // when
    const text = missingText(["producer", "alcohol", "offers"], t, "en");

    // then
    expect(text).toBe("the producer, the alcohol and a format");
  });

  it("joins them in Portuguese in Portuguese", async () => {
    // given
    await i18next.changeLanguage("pt");
    const pt = i18next.getFixedT("pt", "cellar");

    // when
    const text = missingText(["name", "offers"], pt, "pt");

    // then
    expect(text).toBe("um nome e um formato");
  });
});
