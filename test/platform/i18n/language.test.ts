import i18next from "i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changeLanguage } from "@/platform/i18n/language";

function preferInBrowser(languages: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

type Counting = (key: string, options: { ns: string; count: number }) => string;

async function openConsole() {
  await i18next.changeLanguage();
}

describe("the language in effect", () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("is the first of the browser's languages that Console has, in the browser's order", async () => {
    // given
    preferInBrowser(["fr-FR", "pt-PT", "en"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("takes Portuguese or English in any region", async () => {
    // given
    preferInBrowser(["pt-BR", "en-GB"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("is Portuguese when the browser has neither", async () => {
    // given
    preferInBrowser(["es-ES", "fr-FR"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("is the one you chose before, over the browser's", async () => {
    // given
    localStorage.setItem("lume.language", "pt");
    preferInBrowser(["en-GB"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("isn't kept when it only comes from the browser", async () => {
    // given
    preferInBrowser(["en-GB"]);

    // when
    await openConsole();

    // then
    expect(localStorage.getItem("lume.language")).toBeNull();
  });

  it("is kept for next time when it changes", async () => {
    // given
    await changeLanguage("en");

    // when
    await changeLanguage("pt");

    // then
    expect(localStorage.getItem("lume.language")).toBe("pt");
  });

  it("sets the page's language as pt-PT", async () => {
    // when
    await changeLanguage("pt");

    // then
    expect(document.documentElement.lang).toBe("pt-PT");
  });

  it("sets the page's language as en-GB", async () => {
    // given
    await changeLanguage("pt");

    // when
    await changeLanguage("en");

    // then
    expect(document.documentElement.lang).toBe("en-GB");
  });

  it("counts zero in the plural in Portuguese, as Portugal does, and one in the singular", () => {
    // given
    i18next.addResources("pt", "counting", {
      wine_one: "{{count}} vinho",
      wine_other: "{{count}} vinhos",
    });
    const t = i18next.getFixedT("pt") as unknown as Counting;

    // when
    const counted = [0, 1, 2].map((count) => t("wine", { ns: "counting", count }));

    // then
    expect(counted).toEqual(["0 vinhos", "1 vinho", "2 vinhos"]);
  });
});
