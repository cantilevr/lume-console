import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { answer, api, noAnswer } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("/", () => {
  it("sends you to your account's home when you're in one", async () => {
    // given
    const account = anAccount();

    // when
    const { router } = renderRoute("/", { as: aPerson({ accounts: [account] }) });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${account.id}`));
  });

  it("sends you to the account you last opened here, when you're still in it", async () => {
    // given
    const adega = anAccount({ name: "Adega do Porto" });
    const casa = anAccount({ name: "Casa Ferreira" });
    localStorage.setItem("lume.lastAccount", casa.id);

    // when
    const { router } = renderRoute("/", { as: aPerson({ accounts: [adega, casa] }) });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${casa.id}`));
  });

  it("sends you to choose an account when you're no longer in the last one", async () => {
    // given
    localStorage.setItem("lume.lastAccount", crypto.randomUUID());

    // when
    const { router } = renderRoute("/", {
      as: aPerson({ accounts: [anAccount(), anAccount()] }),
    });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/accounts"));
  });

  it("sends you to choose an account when none is remembered here", async () => {
    // when
    const { router } = renderRoute("/", {
      as: aPerson({ accounts: [anAccount(), anAccount()] }),
    });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/accounts"));
  });

  it("shows No account when you're in none", async () => {
    // when
    const { router } = renderRoute("/", { as: aPerson() });

    // then
    expect(
      await screen.findByRole("heading", { name: "You're not in any account yet" }),
    ).toBeDefined();
    expect(router.state.location.pathname).toBe("/");
  });

  it("shows Couldn't reach lume when your accounts can't load", async () => {
    // given
    api.use(answer("get", "/identity/me", aMe()), noAnswer("get", "/accounts"));

    // when
    renderRoute("/");

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });
});
