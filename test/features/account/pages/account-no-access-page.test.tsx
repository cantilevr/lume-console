import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function openAccountYouAreNotIn(person = aPerson()) {
  const accountId = crypto.randomUUID();
  api.use(refuse("get", `/accounts/${accountId}`, 404, "account.account.not_found"));
  return renderRoute(`/accounts/${accountId}`, { as: person });
}

describe("No access to this account", () => {
  it("says you don't have access, under the bar with your email", async () => {
    // when
    openAccountYouAreNotIn(aPerson({ me: aMe({ email: "ana@casa.pt" }) }));

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "No access to this account" }),
    ).toBeDefined();
    expect(screen.getByText("You don't have access to this account.")).toBeDefined();
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("goes to your accounts", async () => {
    // given
    const user = userEvent.setup();
    const { router } = openAccountYouAreNotIn();

    // when
    await user.click(await screen.findByRole("link", { name: "Go to your accounts" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    openAccountYouAreNotIn(aPerson({ me: aMe({ language: "pt" }) }));

    // then
    expect(await screen.findByRole("heading", { name: "Sem acesso a esta conta" })).toBeDefined();
    expect(screen.getByText("Não tem acesso a esta conta.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir para as suas contas" })).toBeDefined();
  });

  it("goes to choosing an account, not back to it, when it was the last one you opened", async () => {
    // given
    const user = userEvent.setup();
    const left = anAccount({ name: "Adega do Porto" });
    localStorage.setItem("lume.lastAccount", left.id);
    const { router } = renderRoute("/", {
      as: aPerson({ accounts: [left, anAccount({ name: "Casa Ferreira" })] }),
    });
    api.use(refuse("get", `/accounts/${left.id}`, 403, "access.denied"));

    await screen.findByRole("heading", { name: "No access to this account" });
    await waitFor(() => expect(router.state.status).toBe("idle"));

    // when
    await user.click(screen.getByRole("link", { name: "Go to your accounts" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/accounts"));
    expect(localStorage.getItem("lume.lastAccount")).toBeNull();
  });
});
