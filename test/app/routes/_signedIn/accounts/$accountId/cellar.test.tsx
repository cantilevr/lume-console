import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../../../builders/account";
import { anOwner } from "../../../../../builders/people";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("Cellar's route", () => {
  it("goes to Wines with Cellar on and cellar:wines:list held", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    const { router } = renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}/cellar/wines`);
    await waitFor(() => expect(document.title).toBe(`Wines · ${account.name} · lume`));
  });

  it("shows Product off, in the shell, while Cellar is off", async () => {
    // given
    const owner = anOwner({ products: ["menu"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "Cellar isn't on" })).toBeDefined();
    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeDefined();
  });

  it("shows No access with Cellar on but without cellar:wines:list", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    account.permissions = account.permissions.filter((held) => held !== "cellar:wines:list");

    // when
    renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
  });
});
