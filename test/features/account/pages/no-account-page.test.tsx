import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, API_URL, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("No account", () => {
  it("says you're in no account yet, under the bar with your email", async () => {
    // when
    renderRoute("/", { as: aPerson({ me: aMe({ email: "ana@casa.pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "You're not in any account yet" }),
    ).toBeDefined();
    expect(
      screen.getByText("When someone gives you access to an account, it shows up here."),
    ).toBeDefined();
    expect(screen.getByText("lume")).toBeDefined();
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    expect(screen.getAllByRole("button", { name: "Sign out" })).toHaveLength(2);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it.each([
    ["the bar", 0],
    ["under the message", 1],
  ])("signs you out from %s, back to /sign-in", async (_, which) => {
    // given
    let signedOut = false;
    const user = userEvent.setup();
    const { router } = renderRoute("/", { as: aPerson() });
    const buttons = await screen.findAllByRole("button", { name: "Sign out" });
    api.use(
      http.delete(`${API_URL}/identity/sessions/current`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
      refuse("get", "/identity/me", 401, "auth.required"),
    );

    // when
    await user.click(buttons[which] as HTMLElement);

    // then
    await waitFor(() => expect(router.state.location.href).toBe("/sign-in"));
    expect(signedOut).toBe(true);
  });

  it("keeps you here, with a toast, when signing out fails", async () => {
    // given
    const user = userEvent.setup();
    const { router } = renderRoute("/", { as: aPerson() });
    api.use(refuse("delete", "/identity/sessions/current", 500, "server.error"));
    const [bar] = await screen.findAllByRole("button", { name: "Sign out" });

    // when
    await user.click(bar as HTMLElement);

    // then
    expect(await screen.findByText("Couldn't sign you out. Try again.")).toBeDefined();
    expect(router.state.location.pathname).toBe("/");
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    renderRoute("/", { as: aPerson({ me: aMe({ language: "pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { name: "Ainda não pertence a nenhuma conta" }),
    ).toBeDefined();
    expect(
      screen.getByText("Quando alguém lhe der acesso a uma conta, ela aparece aqui."),
    ).toBeDefined();
    expect(screen.getAllByRole("button", { name: "Terminar sessão" })).toHaveLength(2);
  });
});
