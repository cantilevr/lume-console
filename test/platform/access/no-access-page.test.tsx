import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { renderInAccount } from "./in-account";
import { changeLanguage } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";

function Page() {
  return <h1>Details</h1>;
}

describe("No access", () => {
  it("shows where a page you may not open would be, naming the account", async () => {
    // when
    renderInAccount(anAccount({ name: "Casa Ferreira", permissions: [] }), Page, {
      needing: "account:accounts:view",
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "No access" })).toBeDefined();
    expect(
      screen.getByText(
        "You don't have access to this page. Ask an owner of Casa Ferreira for access.",
      ),
    ).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Details" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("goes to the account's home", async () => {
    // given
    const user = userEvent.setup();
    const account = anAccount({ permissions: [] });
    const { router } = renderInAccount(account, Page, { needing: "account:accounts:view" });

    // when
    await user.click(await screen.findByRole("link", { name: "Go to home" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${account.id}`));
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    await changeLanguage("pt");

    // when
    renderInAccount(anAccount({ name: "Casa Ferreira", permissions: [] }), Page, {
      needing: "account:accounts:view",
    });

    // then
    expect(await screen.findByRole("heading", { name: "Sem acesso" })).toBeDefined();
    expect(
      screen.getByText(
        "Não tem acesso a esta página. Peça acesso a um proprietário de Casa Ferreira.",
      ),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir para o início" })).toBeDefined();
  });

  it("lets the page open when its permission is held", async () => {
    // when
    renderInAccount(anAccount({ permissions: ["account:accounts:view"] }), Page, {
      needing: "account:accounts:view",
    });

    // then
    expect(await screen.findByRole("heading", { name: "Details" })).toBeDefined();
  });
});
