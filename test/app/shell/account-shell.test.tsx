import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { aMe } from "../../builders/identity";
import { anOwner, aPerson } from "../../builders/people";
import { answerWineCounts } from "../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("The shell", () => {
  it("draws the sidebar and the top bar around a page in an account", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira" });
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id));

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    expect(await screen.findByRole("navigation", { name: "breadcrumb" })).toBeDefined();
    expect(screen.getAllByRole("button", { name: "Show or hide the menu" })).not.toEqual([]);
    expect(screen.getAllByRole("link", { name: "Home" })).not.toEqual([]);
    expect(screen.getByRole("button", { name: "Settings" })).toBeDefined();
    expect(screen.getByRole("button", { name: /Ana Ferreira/ })).toBeDefined();
    expect(screen.getByRole("main")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const account = anAccount();

    // when
    renderRoute(`/accounts/${account.id}/settings/details`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("button", { name: "Definições" })).toBeDefined();
    expect(screen.getAllByRole("link", { name: "Início" })).not.toEqual([]);
    expect(screen.getAllByRole("link", { name: "Detalhes" })).not.toEqual([]);
    expect(screen.getAllByRole("button", { name: "Mostrar ou esconder o menu" })).not.toEqual([]);
  });

  it("shows No access inside the shell for a page you may not open", async () => {
    // given
    const account = anAccount({ permissions: [] });

    // when
    renderRoute(`/accounts/${account.id}/settings/details`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "No access" })).toBeDefined();
    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeDefined();
  });
});
