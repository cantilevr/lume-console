import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../../builders/people";
import { api, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("A wine that's gone", () => {
  it("says the wine was removed, with a way to Wines", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    const wineId = crypto.randomUUID();
    api.use(
      refuse("get", `/accounts/${account.id}/cellar/wines/${wineId}`, 404, "cellar.wine.not_found"),
    );

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/${wineId}`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "This wine was removed." })).toBeDefined();
    expect(screen.getByRole("link", { name: "Go to Wines" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines`,
    );
  });
});
