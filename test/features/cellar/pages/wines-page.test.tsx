import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function anOwnerWithCellar() {
  const owner = anOwner({ products: ["cellar"] });
  const [account] = owner.accounts;
  return { owner, account };
}

describe("Wines", () => {
  it("says No wines yet in an account with none", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = within(await screen.findByRole("main"));
    expect(await main.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(main.getByRole("heading", { level: 2, name: "No wines yet" })).toBeDefined();
    expect(main.getByText("Add your first wine.")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Wines · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("doesn't say No wines yet in an account with wines", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([aWine()])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "No wines yet" })).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Vinhos" })).toBeDefined();
    expect(screen.getByRole("heading", { level: 2, name: "Ainda sem vinhos" })).toBeDefined();
    expect(screen.getByText("Adicione o primeiro vinho.")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Vinhos · Casa Ferreira · lume"));
  });

  it("shows its skeleton while the wines load", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const wines = answerOnRelease("get", `/accounts/${account.id}/cellar/wines`, aPageOf([]));
    api.use(wines.handler);

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = await screen.findByRole("main");
    await waitFor(() => expect(main.querySelectorAll("[data-slot=skeleton]")).toHaveLength(1));
    expect(within(main).queryByRole("heading", { name: "Wines" })).toBeNull();
    wines.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
  });
});
