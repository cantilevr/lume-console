import { describe, expect, it } from "vitest";
import { formattedMoney, formattedNumber } from "@/platform/i18n/formats";

describe("formattedMoney", () => {
  it("writes euros as Portugal does in Portuguese", () => {
    expect(formattedMoney({ cents: 1250, currency: "EUR" }, "pt")).toBe("12,50\u00a0€");
  });

  it("writes euros as Britain does in English", () => {
    expect(formattedMoney({ cents: 1250, currency: "EUR" }, "en")).toBe("€12.50");
  });
});

describe("formattedNumber", () => {
  it("writes a decimal with the language's separator", () => {
    expect(formattedNumber(1.5, "pt")).toBe("1,5");
    expect(formattedNumber(1.5, "en")).toBe("1.5");
  });
});
