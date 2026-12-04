import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { aPerson } from "../../builders/people";
import { renderRoute } from "@/platform/testing/render-route";

async function openTheAccountMenu() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /Casa Ferreira/ }));
  return user;
}

describe("The account at the top", () => {
  it("is only a label, with its name and products, when you're in one account", async () => {
    // given
    const account = anAccount({ name: "Casa Ferreira", products: ["cellar", "menu"] });

    // when
    renderRoute(`/accounts/${account.id}`, { as: aPerson({ accounts: [account] }) });

    // then
    expect(await screen.findByText("Cellar, Menu")).toBeDefined();
    expect(screen.queryByRole("button", { name: /Casa Ferreira/ })).toBeNull();
  });

  it("opens a menu of your accounts, the current one ticked", async () => {
    // given
    const casa = anAccount({ name: "Casa Ferreira" });
    const adega = anAccount({ name: "Adega do Porto" });
    renderRoute(`/accounts/${casa.id}`, { as: aPerson({ accounts: [adega, casa] }) });

    // when
    await openTheAccountMenu();

    // then
    const choices = screen.getAllByRole("menuitemradio");
    expect(choices.map((choice) => choice.textContent)).toEqual([
      "APAdega do Porto",
      "CFCasa Ferreira",
    ]);
    expect(choices.map((choice) => choice.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(screen.getByRole("menuitem", { name: "All accounts" })).toBeDefined();
  });

  it("opens the home of the account you choose", async () => {
    // given
    const casa = anAccount({ name: "Casa Ferreira" });
    const adega = anAccount({ name: "Adega do Porto" });
    const { router } = renderRoute(`/accounts/${casa.id}`, {
      as: aPerson({ accounts: [adega, casa] }),
    });
    const user = await openTheAccountMenu();

    // when
    screen.getByRole("menuitemradio", { name: /Adega do Porto/ }).focus();
    await user.keyboard("{Enter}");

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${adega.id}`));
  });

  it("goes to /accounts on All accounts", async () => {
    // given
    const casa = anAccount({ name: "Casa Ferreira" });
    const adega = anAccount({ name: "Adega do Porto" });
    const { router } = renderRoute(`/accounts/${casa.id}`, {
      as: aPerson({ accounts: [adega, casa] }),
    });
    const user = await openTheAccountMenu();

    // when
    await user.click(screen.getByRole("menuitem", { name: "All accounts" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/accounts"));
  });
});
