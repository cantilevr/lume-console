import { changeMe } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { renderInAccount } from "./in-account";
import { changeLanguage } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, refuse } from "@/platform/testing/api";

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

  it("shows when a 403 elsewhere takes the permission away while you're on the page", async () => {
    // given
    const account = anAccount({ permissions: ["account:accounts:view"] });
    const { queryClient } = renderInAccount(account, Page, { needing: "account:accounts:view" });
    expect(await screen.findByRole("heading", { name: "Details" })).toBeDefined();
    api.use(
      answer("get", `/accounts/${account.id}`, { ...account, permissions: [] }),
      refuse("patch", "/identity/me", 403, "access.denied"),
    );

    // when
    await failToChangeLanguage(queryClient);

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
  });

  it("leaves an account that refuses you to the account's own failure", async () => {
    // given
    const account = anAccount();
    api.use(refuse("get", `/accounts/${account.id}`, 403, "access.denied"));

    // when
    renderInAccount(account, Page, { needing: "account:accounts:view", loaded: false });

    // then
    expect(await screen.findByRole("heading", { name: "The account's own failure" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "No access" })).toBeNull();
  });
});

async function failToChangeLanguage(queryClient: QueryClient) {
  try {
    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => changeMe({ language: "pt" }) })
      .execute(undefined);
  } catch {
    return;
  }
}
