import type { WineResponse } from "@cantilevr/lume-api-client";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

async function rowsOf(wines: WineResponse[], person: Person = anOwner({ products: ["cellar"] })) {
  const [account] = person.accounts;
  api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf(wines)));
  renderRoute(`/accounts/${account.id}/cellar/wines`, { as: person });
  const table = await screen.findByRole("table");
  const [header, ...rows] = within(table).getAllByRole("row");
  return { header, rows };
}

function cellsOf(row: HTMLElement) {
  return Array.from(row.children, (cell) => cell.textContent);
}

describe("WineTable", () => {
  it("links each row to its wine's page, by its name", async () => {
    // given
    const person = anOwner({ products: ["cellar"] });
    const [account] = person.accounts;
    const wine = aWine({ name: { pt: "Reserva" } });

    // when
    const { rows } = await rowsOf([wine], person);

    // then
    expect(within(rows[0]).getByRole("link", { name: "Reserva" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines/${wine.id}`,
    );
  });

  it("shows each wine's name, producer, region, vintage, status and price", async () => {
    // given
    const wine = aWine({
      name: { pt: "Reserva Vinhas Velhas" },
      producer: "Quinta do Crasto",
      region: "Douro",
      vintage: 2020,
      offers: [
        { id: "a", label: null, price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 },
      ],
    });

    // when
    const { header, rows } = await rowsOf([wine]);

    // then
    expect(cellsOf(header)).toEqual([
      "",
      "Name",
      "Producer",
      "Region",
      "Vintage",
      "Status",
      "Price",
    ]);
    expect(cellsOf(rows[0])).toEqual([
      "",
      "Reserva Vinhas Velhas",
      "Quinta do Crasto",
      "Douro",
      "2020",
      "Draft",
      "€12.50 · 750 ml",
    ]);
  });

  it("says No name, muted, for a wine without a name, and NV without a vintage", async () => {
    // when
    const { rows } = await rowsOf([aWine({ name: null, vintage: null })]);

    // then
    const noName = within(rows[0]).getByRole("cell", { name: "No name" });
    expect(noName.className).toContain("text-muted-foreground");
    expect(within(rows[0]).getByRole("cell", { name: "NV" })).toBeDefined();
  });

  it("shows no price for a wine with no formats", async () => {
    // when
    const { rows } = await rowsOf([aWine({ offers: [] })]);

    // then
    expect(cellsOf(rows[0]).at(-1)).toBe("");
  });

  it("shows the name in your language when the account has it", async () => {
    // given
    const owner = anOwner({ products: ["cellar"], languages: ["pt", "en"] });

    // when
    const { rows } = await rowsOf([aWine({ name: { pt: "Tinto", en: "Red" } })], owner);

    // then
    expect(cellsOf(rows[0])[1]).toBe("Red");
  });

  it("shows the name in the account's main language when it doesn't have yours", async () => {
    // given
    const owner = anOwner({ products: ["cellar"], languages: ["pt"] });

    // when
    const { rows } = await rowsOf([aWine({ name: { pt: "Tinto", en: "Red" } })], owner);

    // then
    expect(cellsOf(rows[0])[1]).toBe("Tinto");
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const person = { ...owner, me: aMe({ language: "pt" }) };
    const wine = aWine({
      name: null,
      vintage: null,
      offers: [
        { id: "a", label: null, price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 },
      ],
    });

    // when
    const { header, rows } = await rowsOf([wine, aWine({ status: "PUBLISHED" })], person);

    // then
    expect(cellsOf(header)).toEqual([
      "",
      "Nome",
      "Produtor",
      "Região",
      "Colheita",
      "Estado",
      "Preço",
    ]);
    expect(cellsOf(rows[0])).toEqual(
      expect.arrayContaining(["Sem nome", "NV", "Rascunho", "12,50\u00a0€ · 750 ml"]),
    );
    expect(within(rows[1]).getByText("Publicado")).toBeDefined();
  });
});
