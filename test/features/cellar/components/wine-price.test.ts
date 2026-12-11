import type { OfferResponse } from "@cantilevr/lume-api-client";
import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { aWine } from "../../../builders/wine";
import { offerText, winePrice } from "@/features/cellar/components/wine-price";

function anOffer(cents: number, volumeMl = 750, units = 1): OfferResponse {
  return {
    id: crypto.randomUUID(),
    label: null,
    price: { cents, currency: "EUR" },
    units,
    volumeMl,
  };
}

function priceOf(offers: OfferResponse[], language: "pt" | "en" = "en") {
  return winePrice(aWine({ offers }), language, i18next.getFixedT(language, "cellar"));
}

describe("winePrice", () => {
  it("is the cheapest format's price, with its size", () => {
    // given
    const offers = [anOffer(2400, 1500), anOffer(1250), anOffer(3000)];

    // when
    const price = priceOf(offers);

    // then
    expect(price).toBe("€12.50 · 750 ml");
  });

  it("gives a size from a litre in litres", () => {
    // given
    const offers = [anOffer(2400, 1500)];

    // when
    const price = priceOf(offers);

    // then
    expect(price).toBe("€24.00 · 1.5 l");
  });

  it("gives a case's units with its size", () => {
    // given
    const offers = [anOffer(6000, 750, 6)];

    // when
    const price = priceOf(offers);

    // then
    expect(price).toBe("€60.00 · 6 × 750 ml");
  });

  it("is written as Portuguese writes it", () => {
    // given
    const offers = [anOffer(2400, 1500)];

    // when
    const price = priceOf(offers, "pt");

    // then
    expect(price).toBe("24,00 € · 1,5 l");
  });

  it("is none for a wine with no formats", () => {
    // when
    const price = priceOf([]);

    // then
    expect(price).toBeNull();
  });
});

describe("offerText", () => {
  it("is the format's size, then its price", () => {
    // when
    const texts = [anOffer(1250), anOffer(7000, 750, 6)].map((offer) =>
      offerText(offer, "en", i18next.getFixedT("en", "cellar")),
    );

    // then
    expect(texts).toEqual(["750 ml · €12.50", "6 × 750 ml · €70.00"]);
  });
});
