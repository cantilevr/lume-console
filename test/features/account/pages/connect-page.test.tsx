import * as Sentry from "@sentry/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe, anAuthorization } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { rememberLastAccount } from "@/features/account/storage/last-account";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, API_URL, noAnswer, refuse } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

const connectable = (name: string) =>
  anAccount({ name, permissions: ["account:accounts:view", "identity:agents:connect"] });

function answerAuthorization(authorization = anAuthorization()) {
  api.use(answer("get", `/identity/authorizations/${authorization.id}`, authorization));
  return authorization;
}

function answerAllow(accountId: string) {
  const sent: unknown[] = [];
  api.use(
    http.post(`${API_URL}/accounts/${accountId}/identity/agents`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ redirectTo: AGENT_ADDRESS }, { status: 201 });
    }),
  );
  return sent;
}

function answerDenial(authorizationId: string) {
  const denials = { count: 0 };
  api.use(
    http.post(`${API_URL}/identity/authorizations/${authorizationId}/denial`, () => {
      denials.count += 1;
      return HttpResponse.json({ redirectTo: AGENT_ADDRESS });
    }),
  );
  return denials;
}

const AGENT_ADDRESS = "http://127.0.0.1:33418/callback?code=a-code&state=xyz";

function watchCalls() {
  const calls: string[] = [];
  const onCall = ({ request }: { request: Request }) => calls.push(new URL(request.url).pathname);

  api.events.on("request:start", onCall);
  onTestFinished(() => api.events.removeListener("request:start", onCall));
  return calls;
}

describe("Connect an agent", () => {
  it("asks to let the agent work, as you, in the one account where you may connect it", async () => {
    // given
    const authorization = answerAuthorization();

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: anOwner({ name: "Casa Ferreira" }),
    });

    // then
    const title = await screen.findByRole("heading", { level: 1, name: "Claude" });
    expect(
      screen.getByText("claude.ai", { selector: "[data-slot=card-description]" }),
    ).toBeDefined();
    expect(screen.getByText("Claude wants to work in Casa Ferreira as you.")).toBeDefined();
    expect(
      screen.getByText(
        "It can do what you can do in this account, until you disconnect it in Settings.",
      ),
    ).toBeDefined();
    expect(screen.getByText("It will return to claude.ai.")).toBeDefined();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("button", { name: "Allow" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(title));
    await waitFor(() => expect(document.title).toBe("Connect an agent · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("says an agent that registered itself is unverified", async () => {
    // given
    const authorization = answerAuthorization(
      anAuthorization({
        clientId: "4f2c8a1e-0b7d-4e59-9a36-1c5d8e2f7b40",
        clientKind: "registered",
        clientName: "Wine helper",
        redirectHost: "winehelper.example",
      }),
    );

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });

    // then
    expect(await screen.findByRole("heading", { name: "Wine helper" })).toBeDefined();
    expect(screen.getByText("Unverified")).toBeDefined();
    expect(screen.getByText("It will return to winehelper.example.")).toBeDefined();
  });

  it("offers only the accounts where you may connect an agent, starting on the last one you opened", async () => {
    // given
    const authorization = answerAuthorization();
    const adega = connectable("Adega do Porto");
    const casa = connectable("Casa Ferreira");
    const quinta = anAccount({ name: "Quinta do Vale", permissions: ["account:accounts:view"] });
    rememberLastAccount(casa.id);
    const user = userEvent.setup();

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [adega, casa, quinta] }),
    });

    // then
    const account = await screen.findByRole("combobox", { name: "Account" });
    expect(within(account).getByText("Casa Ferreira")).toBeDefined();
    expect(screen.getByText("Claude wants to work in Casa Ferreira as you.")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
    await user.click(account);
    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Adega do Porto", "Casa Ferreira"]);
  });

  it("names the account you pick in its sentence", async () => {
    // given
    const authorization = answerAuthorization();
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [connectable("Adega do Porto"), connectable("Casa Ferreira")] }),
    });

    // when
    await user.click(await screen.findByRole("combobox", { name: "Account" }));
    await user.click(screen.getByRole("option", { name: "Casa Ferreira" }));

    // then
    expect(screen.getByText("Claude wants to work in Casa Ferreira as you.")).toBeDefined();
  });

  it("starts on the first account when the last one you opened isn't among them", async () => {
    // given
    const authorization = answerAuthorization();
    rememberLastAccount(crypto.randomUUID());

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [connectable("Adega do Porto"), connectable("Casa Ferreira")] }),
    });

    // then
    const account = await screen.findByRole("combobox", { name: "Account" });
    expect(within(account).getByText("Adega do Porto")).toBeDefined();
  });

  it("says only an owner can connect an agent when you may connect it in no account", async () => {
    // given
    const authorization = answerAuthorization();

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [anAccount({ permissions: ["account:accounts:view"] })] }),
    });

    // then
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "Only an account's owner can connect an agent",
    });
    expect(screen.getByText("Ask an owner of the account to connect it.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("says the agent's request isn't valid at ?error=, calling nothing", async () => {
    // given
    const calls = watchCalls();

    // when
    renderRoute("/connect?error=identity.oauth_client.unknown");

    // then
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "This agent's request isn't valid",
    });
    expect(
      screen.getByText(
        "Ask your agent to connect again. If it keeps happening, the agent's maker can fix it.",
      ),
    ).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(calls).toEqual([]);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it.each([
    ["no authorization", "/connect"],
    ["an authorization that isn't a UUID", "/connect?authorization=not-an-id"],
  ])("says the request has expired for %s, calling nothing", async (_, path) => {
    // given
    const calls = watchCalls();

    // when
    renderRoute(path);

    // then
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "This request has expired",
    });
    expect(screen.getByText("Start again from your agent.")).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect(calls).toEqual([]);
  });

  it.each([
    "identity.authorization.not_found",
    "identity.authorization.expired",
    "identity.authorization.answered",
  ])("says the request has expired on %s", async (code) => {
    // given
    const id = crypto.randomUUID();
    api.use(
      refuse("get", `/identity/authorizations/${id}`, code.endsWith("found") ? 404 : 422, code),
    );

    // when
    renderRoute(`/connect?authorization=${id}`, { as: anOwner() });

    // then
    expect(await screen.findByRole("heading", { name: "This request has expired" })).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("sends you to sign in, keeping the request, when you aren't signed in", async () => {
    // given
    const id = crypto.randomUUID();
    api.use(refuse("get", "/identity/me", 401, "auth.required"));

    // when
    const { router } = renderRoute(`/connect?authorization=${id}`);

    // then
    await waitFor(() => expect(router.state.location.href).toBe(`/sign-in?authorization=${id}`));
  });

  it("loads you as the signed-in pages do: your language, and Sentry's user", async () => {
    // given
    const authorization = answerAuthorization();
    const me = aMe({ language: "pt" });

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ me, accounts: [connectable("Casa Ferreira")] }),
    });

    // then
    expect(
      await screen.findByText("Claude quer trabalhar em Casa Ferreira em seu nome."),
    ).toBeDefined();
    expect(i18next.resolvedLanguage).toBe("pt");
    expect(Sentry.getIsolationScope().getUser()).toEqual({ id: me.id });
    await waitFor(() => expect(document.title).toBe("Ligar um agente · lume"));
  });

  it("changes your language from the links under the card", async () => {
    // given
    const authorization = answerAuthorization();
    const me = aMe({ language: "en" });
    const sent: unknown[] = [];
    api.use(
      http.patch(`${API_URL}/identity/me`, async ({ request }) => {
        const body = await request.json();
        sent.push(body);
        return HttpResponse.json({ ...me, language: "pt" });
      }),
    );
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ me, accounts: [connectable("Casa Ferreira")] }),
    });

    // when
    await user.click(await screen.findByRole("button", { name: "Português" }));

    // then
    expect(
      await screen.findByText("Claude quer trabalhar em Casa Ferreira em seu nome."),
    ).toBeDefined();
    expect(sent).toEqual([{ language: "pt" }]);
  });

  it("changes the tab's title at once from the links under the card, before your language is saved", async () => {
    // given
    const authorization = answerAuthorization();
    const me = aMe({ language: "en" });
    const saving = answerOnRelease("patch", "/identity/me", { ...me, language: "pt" });
    api.use(saving.handler);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ me, accounts: [connectable("Casa Ferreira")] }),
    });
    await waitFor(() => expect(document.title).toBe("Connect an agent · lume"));

    // when
    await user.click(await screen.findByRole("button", { name: "Português" }));

    // then
    await waitFor(() => expect(document.title).toBe("Ligar um agente · lume"));
    expect(screen.getByText("Claude quer trabalhar em Casa Ferreira em seu nome.")).toBeDefined();
  });

  it("changes your language from the links under the card when the request has expired", async () => {
    // given
    const id = crypto.randomUUID();
    const me = aMe({ language: "en" });
    api.use(
      refuse("get", `/identity/authorizations/${id}`, 422, "identity.authorization.expired"),
      http.patch(`${API_URL}/identity/me`, () => HttpResponse.json({ ...me, language: "pt" })),
    );
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${id}`, { as: aPerson({ me }) });

    // when
    await user.click(await screen.findByRole("button", { name: "Português" }));

    // then
    expect(await screen.findByRole("heading", { name: "Este pedido expirou" })).toBeDefined();
  });

  it.each([
    ["no answer", () => noAnswer("get", "/identity/me")],
    ["a 5xx", () => refuse("get", "/identity/me", 503, "server.unavailable")],
  ])("shows Couldn't reach lume when loading you gets %s", async (_, failure) => {
    // given
    api.use(failure());

    // when
    renderRoute(`/connect?authorization=${crypto.randomUUID()}`);

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });

  it("shows Couldn't reach lume when the request gets no answer", async () => {
    // given
    const id = crypto.randomUUID();
    api.use(noAnswer("get", `/identity/authorizations/${id}`));

    // when
    renderRoute(`/connect?authorization=${id}`, { as: anOwner() });

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });

  it("shows This page couldn't load, filling the screen, on any other refusal, and loads again on Try again", async () => {
    // given
    const authorization = anAuthorization();
    api.use(refuse("get", `/identity/authorizations/${authorization.id}`, 429, "request.too_many"));
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "This page couldn't load.",
    });
    expect(screen.getByText("Check your connection and try again.")).toBeDefined();
    expect(screen.getByRole("main").contains(title)).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
    answerAuthorization(authorization);

    // when
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // then
    expect(await screen.findByRole("heading", { name: "Claude" })).toBeDefined();
  });

  it("shows the reference with a refusal only Console can cause", async () => {
    // given
    const id = crypto.randomUUID();
    api.use(
      refuse("get", `/identity/authorizations/${id}`, 400, "request.malformed", {
        traceId: "4b9d2e71c0a34f5e8d6c1b2a3f4e5d6c",
      }),
    );

    // when
    renderRoute(`/connect?authorization=${id}`, { as: anOwner() });

    // then
    expect(await screen.findByRole("heading", { name: "This page couldn't load." })).toBeDefined();
    expect(screen.getByText("4b9d2e71")).toBeDefined();
  });

  it("allows the agent in the account you picked, both buttons disabled until the browser leaves", async () => {
    // given
    const authorization = answerAuthorization();
    const adega = connectable("Adega do Porto");
    const casa = connectable("Casa Ferreira");
    const sent = answerAllow(casa.id);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [adega, casa] }),
    });
    await user.click(await screen.findByRole("combobox", { name: "Account" }));
    await user.click(screen.getByRole("option", { name: "Casa Ferreira" }));

    // when
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // then
    await waitFor(() => expect(sent).toEqual([{ authorization: authorization.id }]));
    const allow = screen.getByRole("button", { name: "Allow" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(allow).toHaveProperty("disabled", true);
    expect(allow.getAttribute("aria-busy")).toBe("true");
    expect(cancel).toHaveProperty("disabled", true);
    expect(cancel.getAttribute("aria-busy")).toBeNull();
  });

  it("allows the agent in the account it starts on when the one you picked is no longer offered", async () => {
    // given
    const authorization = answerAuthorization();
    const adega = connectable("Adega do Porto");
    const casa = connectable("Casa Ferreira");
    rememberLastAccount(adega.id);
    const sent = answerAllow(casa.id);
    const user = userEvent.setup();
    const { queryClient } = renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [adega, casa] }),
    });
    expect(await screen.findByText("Claude wants to work in Adega do Porto as you.")).toBeDefined();
    api.use(answer("get", "/accounts", { items: [casa], next: null, total: null }));
    await queryClient.refetchQueries();
    expect(await screen.findByText("Claude wants to work in Casa Ferreira as you.")).toBeDefined();

    // when
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // then
    await waitFor(() => expect(sent).toEqual([{ authorization: authorization.id }]));
  });

  it("disables both buttons while Allow is sent, the spinner on Allow after the delay", async () => {
    // given
    const authorization = answerAuthorization();
    const person = anOwner();
    const held = answerOnRelease("post", `/accounts/${person.accounts[0].id}/identity/agents`, {
      redirectTo: AGENT_ADDRESS,
    });
    api.use(held.handler);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: person });

    // when
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // then
    const allow = screen.getByRole("button", { name: "Allow" });
    expect(allow).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", true);
    await waitFor(() => expect(allow.querySelector("[data-slot=spinner]")).not.toBeNull());
    held.release();
  });

  it("denies the request on Cancel, both buttons disabled until the browser leaves", async () => {
    // given
    const authorization = answerAuthorization();
    const denials = answerDenial(authorization.id);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });

    // when
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(denials.count).toBe(1));
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveProperty("disabled", true);
    expect(cancel.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "Allow" })).toHaveProperty("disabled", true);
  });

  it("denies the request on Cancel when only an account's owner can connect an agent", async () => {
    // given
    const authorization = answerAuthorization();
    const denials = answerDenial(authorization.id);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [anAccount({ permissions: ["account:accounts:view"] })] }),
    });

    // when
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(denials.count).toBe(1));
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", true);
  });

  it.each([
    ["Allow", (person: Person) => `/accounts/${person.accounts[0].id}/identity/agents`],
    ["Cancel", (_: Person, id: string) => `/identity/authorizations/${id}/denial`],
  ])(
    "sends you to sign in, keeping the request, when %s finds you signed out",
    async (name, path) => {
      // given
      const authorization = answerAuthorization();
      const person = anOwner();
      api.use(refuse("post", path(person, authorization.id), 401, "auth.required"));
      const user = userEvent.setup();
      const { router } = renderRoute(`/connect?authorization=${authorization.id}`, { as: person });
      const button = await screen.findByRole("button", { name });
      api.use(refuse("get", "/identity/me", 401, "auth.required"));

      // when
      await user.click(button);

      // then
      await waitFor(() =>
        expect(router.state.location.href).toBe(`/sign-in?authorization=${authorization.id}`),
      );
    },
  );

  it("says the request has expired when the browser brings the page back after an answer", async () => {
    // given
    const authorization = answerAuthorization();
    answerDenial(authorization.id);
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", true),
    );

    // when
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));

    // then
    expect(await screen.findByRole("heading", { name: "This request has expired" })).toBeDefined();
  });

  it("keeps asking when the browser brings the page back before an answer", async () => {
    // given
    const authorization = answerAuthorization();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });
    await screen.findByRole("button", { name: "Allow" });

    // when
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));

    // then
    expect(screen.getByRole("heading", { name: "Claude" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Allow" })).toHaveProperty("disabled", false);
  });

  it.each([
    ["identity.authorization.not_found", 404],
    ["identity.authorization.expired", 422],
    ["identity.authorization.answered", 422],
  ])("says the request has expired when Allow is refused as %s", async (code, status) => {
    // given
    const authorization = answerAuthorization();
    const person = anOwner();
    api.use(refuse("post", `/accounts/${person.accounts[0].id}/identity/agents`, status, code));
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: person });

    // when
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // then
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "This request has expired",
    });
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it("says the request has expired when Cancel is refused as answered", async () => {
    // given
    const authorization = answerAuthorization();
    api.use(
      refuse(
        "post",
        `/identity/authorizations/${authorization.id}/denial`,
        422,
        "identity.authorization.answered",
      ),
    );
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });

    // when
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    // then
    expect(await screen.findByRole("heading", { name: "This request has expired" })).toBeDefined();
  });

  it.each([
    ["no answer", (path: string) => noAnswer("post", path)],
    ["a 5xx", (path: string) => refuse("post", path, 503, "server.unavailable")],
    ["another refusal", (path: string) => refuse("post", path, 429, "request.too_many")],
  ])("says it couldn't send your answer on %s, with the buttons on again", async (_, failure) => {
    // given
    const authorization = answerAuthorization();
    const person = anOwner();
    api.use(failure(`/accounts/${person.accounts[0].id}/identity/agents`));
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: person });

    // when
    await user.click(await screen.findByRole("button", { name: "Allow" }));

    // then
    expect(await screen.findByText("Couldn't send your answer. Try again.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Allow" })).toHaveProperty("disabled", false);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", false);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows the reference when it couldn't send your answer, and sends it again on Allow", async () => {
    // given
    const authorization = answerAuthorization();
    const person = anOwner();
    const path = `/accounts/${person.accounts[0].id}/identity/agents`;
    api.use(
      refuse("post", path, 503, "server.unavailable", {
        traceId: "4b9d2e71c0a34f5e8d6c1b2a3f4e5d6c",
      }),
    );
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, { as: person });
    await user.click(await screen.findByRole("button", { name: "Allow" }));
    expect(await screen.findByText("4b9d2e71")).toBeDefined();
    const sent = answerAllow(person.accounts[0].id);

    // when
    await user.click(screen.getByRole("button", { name: "Allow" }));

    // then
    await waitFor(() => expect(sent).toEqual([{ authorization: authorization.id }]));
    expect(screen.queryByText("Couldn't send your answer. Try again.")).toBeNull();
  });

  it("says it couldn't send your answer when Cancel fails where only an owner can connect an agent", async () => {
    // given
    const authorization = answerAuthorization();
    api.use(noAnswer("post", `/identity/authorizations/${authorization.id}/denial`));
    const user = userEvent.setup();
    renderRoute(`/connect?authorization=${authorization.id}`, {
      as: aPerson({ accounts: [anAccount({ permissions: ["account:accounts:view"] })] }),
    });

    // when
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    // then
    expect(await screen.findByText("Couldn't send your answer. Try again.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveProperty("disabled", false);
  });

  it("shows the card, with a spinner, while the request loads", async () => {
    // given
    const authorization = anAuthorization();
    const held = answerOnRelease(
      "get",
      `/identity/authorizations/${authorization.id}`,
      authorization,
    );
    api.use(held.handler);

    // when
    renderRoute(`/connect?authorization=${authorization.id}`, { as: anOwner() });

    // then
    expect(await screen.findByRole("status", { name: "Loading" })).toBeDefined();
    expect(screen.queryByRole("heading")).toBeNull();
    held.release();
    expect(await screen.findByRole("heading", { name: "Claude" })).toBeDefined();
  });
});
