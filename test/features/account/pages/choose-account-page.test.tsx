import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const adega = () => anAccount({ name: "Adega do Porto", products: ["cellar"] });
const casa = () => anAccount({ name: "Casa Ferreira", products: ["cellar", "menu"] });

describe("Choose an account", () => {
  it("lists your accounts in the API's order, each with its logo, name and products", async () => {
    // when
    renderRoute("/accounts", {
      as: aPerson({ me: aMe({ email: "ana@casa.pt" }), accounts: [casa(), adega()] }),
    });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Choose an account" }),
    ).toBeDefined();
    expect(
      screen.getByText(
        "You're in more than one account. You can switch at any time, from the top of the menu.",
      ),
    ).toBeDefined();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
    const [first, second] = links as [HTMLElement, HTMLElement];
    expect(within(first).getByText("Casa Ferreira")).toBeDefined();
    expect(within(first).getByText("CF")).toBeDefined();
    expect(within(first).getByText("Cellar")).toBeDefined();
    expect(within(first).getByText("Menu")).toBeDefined();
    expect(within(second).getByText("Adega do Porto")).toBeDefined();
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Your accounts · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("opens the account you choose", async () => {
    // given
    const user = userEvent.setup();
    const chosen = adega();
    const { router } = renderRoute("/accounts", {
      as: aPerson({ accounts: [casa(), chosen] }),
    });

    // when
    await user.click(await screen.findByRole("link", { name: /Adega do Porto/ }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${chosen.id}`));
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    renderRoute("/accounts", {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [casa(), adega()] }),
    });

    // then
    expect(await screen.findByRole("heading", { name: "Escolha uma conta" })).toBeDefined();
    expect(
      screen.getByText(
        "Pertence a mais do que uma conta. Pode mudar de conta a qualquer momento, no topo do menu.",
      ),
    ).toBeDefined();
    await waitFor(() => expect(document.title).toBe("As suas contas · lume"));
  });

  it("shows the accounts' skeleton while they load", async () => {
    // given
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    api.use(
      answer("get", "/identity/me", aMe({ email: "ana@casa.pt" })),
      http.get(`${apiUrl}/accounts`, async () => {
        await held;
        return HttpResponse.json(aPageOf([casa(), adega()]));
      }),
    );

    // when
    renderRoute("/accounts");

    // then
    await waitFor(() => expect(document.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4));
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    release();
    expect(await screen.findByRole("heading", { name: "Choose an account" })).toBeDefined();
  });

  it("goes to the home of your only account", async () => {
    // given
    const only = casa();

    // when
    const { router } = renderRoute("/accounts", { as: aPerson({ accounts: [only] }) });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${only.id}`));
  });

  it("goes to / when you're in no account", async () => {
    // when
    const { router } = renderRoute("/accounts", { as: aPerson() });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("shows Couldn't reach lume when your accounts can't load", async () => {
    // given
    api.use(answer("get", "/identity/me", aMe()), noAnswer("get", "/accounts"));

    // when
    renderRoute("/accounts");

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });

  it("signs you out from the bar, back to /sign-in, forgetting the last account", async () => {
    // given
    let signedOut = false;
    const user = userEvent.setup();
    localStorage.setItem("lume.lastAccount", "gone");
    const { router } = renderRoute("/accounts", { as: aPerson({ accounts: [casa(), adega()] }) });
    await screen.findByRole("heading", { level: 1, name: "Choose an account" });
    api.use(
      http.delete(`${apiUrl}/identity/sessions/current`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
      refuse("get", "/identity/me", 401, "auth.required"),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    // then
    await waitFor(() => expect(router.state.location.href).toBe("/sign-in"));
    expect(signedOut).toBe(true);
    expect(localStorage.getItem("lume.lastAccount")).toBeNull();
  });
});
