import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { answerWineCounts } from "../../../builders/wine";
import { api } from "@/platform/testing/api";
import type { Person } from "@/platform/testing/render-route";
import { renderRoute } from "@/platform/testing/render-route";

async function summaryOf(person: Person) {
  api.use(answerWineCounts(person.accounts[0]?.id ?? ""));
  renderRoute(`/accounts/${person.accounts[0]?.id}`, { as: person });
  const main = await screen.findByRole("main");
  return within(main);
}

describe("AccountSummary", () => {
  it("shows the WhatsApp contact formatted, and each product on", async () => {
    // when
    const summary = await summaryOf(
      anOwner({ whatsapp: "+351912345678", products: ["cellar", "menu"] }),
    );

    // then
    expect(summary.getByText("WhatsApp")).toBeDefined();
    expect(summary.getByText("+351 912 345 678")).toBeDefined();
    expect(summary.getByText("Products")).toBeDefined();
    expect(summary.getByText("Cellar", { selector: "[data-slot=badge]" })).toBeDefined();
    expect(summary.getByText("Menu")).toBeDefined();
  });

  it("says Not set and No products on yet when nothing is set", async () => {
    // when
    const summary = await summaryOf(anOwner({ whatsapp: null, products: [] }));

    // then
    expect(summary.getByText("Not set")).toBeDefined();
    expect(summary.getByText("No products on yet")).toBeDefined();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ whatsapp: null, products: [] });

    // when
    const summary = await summaryOf({ ...owner, me: aMe({ language: "pt" }) });

    // then
    expect(summary.getByText("Produtos")).toBeDefined();
    expect(summary.getByText("Não definido")).toBeDefined();
    expect(summary.getByText("Ainda sem produtos ativos")).toBeDefined();
  });
});
