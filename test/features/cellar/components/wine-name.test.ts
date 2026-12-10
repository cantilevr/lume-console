import { describe, expect, it } from "vitest";
import { aWine } from "../../../builders/wine";
import { wineName } from "@/features/cellar/components/wine-name";

describe("wineName", () => {
  it("is the name in your language when the account has it", () => {
    // given
    const wine = aWine({ name: { pt: "Tinto", en: "Red" } });

    // when
    const name = wineName(wine, ["pt", "en"], "en");

    // then
    expect(name).toBe("Red");
  });

  it("is the name in the main language when the wine isn't named in yours", () => {
    // given
    const wine = aWine({ name: { pt: "Tinto" } });

    // when
    const name = wineName(wine, ["pt", "en"], "en");

    // then
    expect(name).toBe("Tinto");
  });

  it("is the name in the main language when the account doesn't have yours", () => {
    // given
    const wine = aWine({ name: { pt: "Tinto", en: "Red" } });

    // when
    const name = wineName(wine, ["pt"], "en");

    // then
    expect(name).toBe("Tinto");
  });

  it("is never a name in a language the account removed", () => {
    // given
    const wine = aWine({ name: { en: "Red" } });

    // when
    const name = wineName(wine, ["pt"], "en");

    // then
    expect(name).toBeNull();
  });

  it("is none for a wine without a name", () => {
    // given
    const wine = aWine({ name: null });

    // when
    const name = wineName(wine, ["pt", "en"], "pt");

    // then
    expect(name).toBeNull();
  });
});
