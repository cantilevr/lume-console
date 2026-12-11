import type { WineResponse } from "@cantilevr/lume-api-client";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { anOwnerWithout } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const filled = {
  producer: "Quinta do Crasto",
  name: { pt: "Reserva", en: "Reserve" },
  region: "Douro",
  grapes: ["Touriga Nacional", "Touriga Franca"],
  vintage: 2019,
  alcohol: 145,
  notes: { pt: "Ameixa.", en: "Plum." },
  offers: [
    {
      id: crypto.randomUUID(),
      volumeMl: 750,
      units: 1,
      price: { cents: 1250, currency: "EUR" as const },
      label: null,
    },
    {
      id: crypto.randomUUID(),
      volumeMl: 750,
      units: 6,
      price: { cents: 7000, currency: "EUR" as const },
      label: { pt: "Garrafeira" },
    },
  ],
};

async function valuesOf(
  wine: WineResponse,
  {
    language = "en",
    languages = ["pt", "en"],
  }: { language?: "pt" | "en"; languages?: ("pt" | "en")[] } = {},
) {
  const reader = anOwnerWithout(["cellar:wines:change"], { products: ["cellar"], languages });
  const [account] = reader.accounts;
  const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
  api.use(answer("get", path, wine));
  renderRoute(path, { as: { ...reader, me: aMe({ language }) } });
  const values = await screen.findAllByRole("definition");
  return new Map(values.map((value) => [value.previousElementSibling?.textContent ?? "", value]));
}

function textsOf(values: Map<string, HTMLElement>) {
  return Object.fromEntries(
    [...values].map(([term, value]) => {
      const lines = value.querySelectorAll("li");
      const text =
        lines.length > 0 ? Array.from(lines, (line) => line.textContent) : value.textContent;
      return [term, text];
    }),
  );
}

describe("WineDetails", () => {
  it("shows each of the wine's values, the formats as a list", async () => {
    // when
    const values = await valuesOf(aWine(filled));

    // then
    expect(textsOf(values)).toEqual({
      Producer: "Quinta do Crasto",
      Name: "Reserve",
      Region: "Douro",
      Grapes: "Touriga Nacional, Touriga Franca",
      Vintage: "2019",
      Alcohol: "14.5%",
      "Tasting notes": "Plum.",
      "Formats and prices": ["750 ml · €12.50", "6 × 750 ml · €70.00"],
    });
  });

  it("shows Not set, muted, where a value is empty", async () => {
    // given
    const empty = aWine({
      producer: null,
      name: null,
      region: null,
      grapes: [],
      vintage: null,
      alcohol: null,
      notes: null,
      offers: [],
    });

    // when
    const values = await valuesOf(empty);

    // then
    const shown = [...values.values()];
    expect(shown.map((value) => value.textContent)).toEqual(Array(8).fill("Not set"));
    const term = screen.getByText("Producer");
    expect(
      shown.every((value) => getComputedStyle(value).color === getComputedStyle(term).color),
    ).toBe(true);
  });

  it("reads the name and notes in the account's main language when the page's isn't the account's", async () => {
    // when
    const values = await valuesOf(aWine(filled), { language: "en", languages: ["pt"] });

    // then
    expect(textsOf(values)).toMatchObject({ Name: "Reserva", "Tasting notes": "Ameixa." });
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    const values = await valuesOf(aWine({ ...filled, region: null }), { language: "pt" });

    // then
    expect(textsOf(values)).toEqual({
      Produtor: "Quinta do Crasto",
      Nome: "Reserva",
      Região: "Não definido",
      Castas: "Touriga Nacional, Touriga Franca",
      Colheita: "2019",
      Álcool: "14,5%",
      "Notas de prova": "Ameixa.",
      "Formatos e preços": ["750 ml · 12,50\u00a0€", "6 × 750 ml · 70,00\u00a0€"],
    });
  });
});
