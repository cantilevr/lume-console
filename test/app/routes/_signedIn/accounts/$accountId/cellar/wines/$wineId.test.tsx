import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../../../../../../builders/people";
import { renderRoute } from "@/platform/testing/render-route";

describe("A wine's route", () => {
  it("shows Page not found, calling nothing, when the wine's id isn't one", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/not-a-wine`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeDefined();
  });

  it("shows No access without cellar:wines:view", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    account.permissions = account.permissions.filter((held) => held !== "cellar:wines:view");

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/${crypto.randomUUID()}`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
  });
});
