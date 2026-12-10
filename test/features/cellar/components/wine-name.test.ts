import { describe, expect, it } from "vitest";
import { aWine } from "../../../builders/wine";
import { wineName } from "@/features/cellar/components/wine-name";

describe("wineName", () => {
  it("is the name in your language when the account has it", () => {
    expect(wineName(aWine({ name: { pt: "Tinto", en: "Red" } }), ["pt", "en"], "en")).toBe("Red");
  });

  it("is the name in the main language when the wine isn't named in yours", () => {
    expect(wineName(aWine({ name: { pt: "Tinto" } }), ["pt", "en"], "en")).toBe("Tinto");
  });

  it("is the name in the main language when the account doesn't have yours", () => {
    expect(wineName(aWine({ name: { pt: "Tinto", en: "Red" } }), ["pt"], "en")).toBe("Tinto");
  });

  it("is never a name in a language the account removed", () => {
    expect(wineName(aWine({ name: { en: "Red" } }), ["pt"], "en")).toBeNull();
  });

  it("is none for a wine without a name", () => {
    expect(wineName(aWine({ name: null }), ["pt", "en"], "pt")).toBeNull();
  });
});
