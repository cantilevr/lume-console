import i18next from "i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { changeLanguage, firstSupported } from "@/platform/i18n/language";

function preferInBrowser(languages: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

async function openConsole() {
  await i18next.changeLanguage();
}

describe("the language in effect", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("is the first of the browser's languages that Console has, in the browser's order", () => {
    // given
    const preferred = ["fr-FR", "en-US", "pt-PT"];

    // when
    const language = firstSupported(preferred);

    // then
    expect(language).toBe("en");
  });

  it("takes any region of Portuguese or English", () => {
    // given
    const preferred = ["pt-BR"];

    // when
    const language = firstSupported(preferred);

    // then
    expect(language).toBe("pt");
  });

  it("is Portuguese when the browser has neither", async () => {
    // given
    localStorage.clear();
    preferInBrowser(["es-ES", "fr-FR"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("is the one you chose before, over the browser's", async () => {
    // given
    localStorage.setItem("lume.language", "en");
    preferInBrowser(["pt-PT"]);

    // when
    await openConsole();

    // then
    expect(i18next.resolvedLanguage).toBe("en");
  });

  it("is kept for next time when it changes", async () => {
    // given
    await changeLanguage("en");

    // when
    await changeLanguage("pt");

    // then
    expect(localStorage.getItem("lume.language")).toBe("pt");
  });

  it("sets the page's language as pt-PT or en-GB", async () => {
    // when
    await changeLanguage("pt");

    // then
    expect(document.documentElement.lang).toBe("pt-PT");
    await changeLanguage("en");
    expect(document.documentElement.lang).toBe("en-GB");
  });
});
