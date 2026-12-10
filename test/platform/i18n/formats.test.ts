import { describe, expect, it } from "vitest";
import { formattedMoney, formattedNumber } from "@/platform/i18n/formats";

describe("formattedMoney", () => {
  it("writes euros as Portugal does in Portuguese", () => {
    // when
    const money = formattedMoney({ cents: 1250, currency: "EUR" }, "pt");

    // then
    expect(money).toBe("12,50 €");
  });

  it("writes euros as Britain does in English", () => {
    // when
    const money = formattedMoney({ cents: 1250, currency: "EUR" }, "en");

    // then
    expect(money).toBe("€12.50");
  });
});

describe("formattedNumber", () => {
  it("writes a decimal with the language's separator", () => {
    // when
    const numbers = [formattedNumber(1.5, "pt"), formattedNumber(1.5, "en")];

    // then
    expect(numbers).toEqual(["1,5", "1.5"]);
  });
});
