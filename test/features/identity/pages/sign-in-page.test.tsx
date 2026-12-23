import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe, anAuthorization } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { releaseSignInToken } from "@/features/identity/api/use-sign-in";
import { changeLanguage } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, API_URL, noAnswer, refuse } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

function openSignIn(path = "/sign-in") {
  api.use(refuse("get", "/identity/me", 401, "auth.required"));
  return renderRoute(path);
}

function sendLinks() {
  const sent: unknown[] = [];
  api.use(
    http.post(`${API_URL}/identity/sign-in-links`, async ({ request }) => {
      sent.push(await request.json());
      return new HttpResponse(null, { status: 202 });
    }),
  );
  return sent;
}

async function askForLink(email: string, user = userEvent.setup()) {
  await user.type(await screen.findByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Email me a link" }));
  return user;
}

function withFakeTime() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

async function waitSeconds(seconds: number) {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  for (let second = 0; second < seconds; second++) act(() => vi.advanceTimersByTime(1000));
}

const AUTHORIZATION_ID = "0f9e8d7c-6b5a-4c3d-8e2f-1a0b9c8d7e6f";

function answerAuthorization() {
  const authorization = anAuthorization({ id: AUTHORIZATION_ID });
  api.use(answer("get", `/identity/authorizations/${AUTHORIZATION_ID}`, authorization));
}

function legalLinks() {
  return ["Terms of service", "Data processing agreement", "Privacy policy"].map((name) => {
    const link = screen.getByRole("link", { name });
    return [name, link.getAttribute("href"), link.getAttribute("target")];
  });
}

afterEach(() => {
  releaseSignInToken();
  vi.useRealTimers();
});

describe("the sign-in page", () => {
  it("asks for your email", async () => {
    // when
    openSignIn();

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Sign in to lume" })).toBeDefined();
    expect(screen.getByText("We'll email you a link to sign in, with no password.")).toBeDefined();
    expect(screen.getByLabelText("Email").getAttribute("placeholder")).toBe("name@example.com");
    expect(screen.queryByText("Your session ended. Sign in again.")).toBeNull();
    await waitFor(() => expect(document.title).toBe("Sign in · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("says your session ended at /sign-in?ended", async () => {
    // when
    openSignIn("/sign-in?ended");

    // then
    expect(await screen.findByText("Your session ended. Sign in again.")).toBeDefined();
  });

  it("sends you to / when you're signed in already", async () => {
    // when
    const { router } = renderRoute("/sign-in", { as: aPerson() });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("asks for your email when lume can't tell whether you're signed in", async () => {
    // given
    api.use(noAnswer("get", "/identity/me"));

    // when
    renderRoute("/sign-in");

    // then
    expect(await screen.findByRole("heading", { name: "Sign in to lume" })).toBeDefined();
  });

  it("refuses a badly formed email before sending it", async () => {
    // given
    const sent = sendLinks();
    openSignIn();

    // when
    await askForLink("ana@casa");

    // then
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("shows an email no account uses under the field", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "email", code: "identity.email.unknown", params: {} }],
      }),
    );
    openSignIn();

    // when
    await askForLink("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText("No account uses this email. Check it, or ask whoever invited you."),
    ).toBeDefined();
  });

  it("says it couldn't send the link when the API doesn't answer", async () => {
    // given
    api.use(noAnswer("post", "/identity/sign-in-links"));
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByText("Couldn't send the link. Try again.")).toBeDefined();
    expect(screen.getByLabelText("Email")).toHaveProperty("value", "ana@casa.pt");
  });

  it("says it couldn't send the link on a 5xx, with the reference", async () => {
    // given
    api.use(refuse("post", "/identity/sign-in-links", 500, "server.error", { traceId: TRACE_ID }));
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByText("Couldn't send the link. Try again.")).toBeDefined();
    expect(screen.getByText(TRACE_ID.slice(0, 8))).toBeDefined();
  });

  it("asks you to check your email once the link is sent", async () => {
    // given
    const sent = sendLinks();
    openSignIn();

    // when
    await askForLink(" ana@casa.pt ");

    // then
    const title = await screen.findByRole("heading", { level: 1, name: "Check your email" });
    expect(document.activeElement).toBe(title);
    expect(
      screen.getByText("We sent a sign-in link to ana@casa.pt. It works for 15 minutes."),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Send again in 60 seconds" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(sent).toEqual([{ email: "ana@casa.pt" }]);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("announces the countdown once", async () => {
    // given
    sendLinks();
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    await waitFor(() =>
      expect(document.querySelector("[aria-live=polite]")?.textContent).toBe(
        "Send again in 60 seconds",
      ),
    );
  });

  it("lets you send again after the minute", async () => {
    // given
    const user = withFakeTime();
    sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });

    // when
    await waitSeconds(59);
    expect(screen.getByRole("button", { name: "Send again in 1 second" })).toBeDefined();
    await waitSeconds(1);

    // then
    expect(screen.getByRole("button", { name: "Send again" })).toHaveProperty("disabled", false);
  });

  it("counts down from Retry-After when asked too soon", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 429, "identity.link.too_soon", {
        params: { retryAfter: 42 },
      }),
    );
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByRole("button", { name: "Send again in 42 seconds" })).toBeDefined();
  });

  it("sends again to the same address, and counts down again", async () => {
    // given
    const user = withFakeTime();
    const sent = sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));

    // then
    expect(await screen.findByRole("button", { name: "Send again in 60 seconds" })).toBeDefined();
    expect(sent).toEqual([{ email: "ana@casa.pt" }, { email: "ana@casa.pt" }]);
  });

  it("counts down from Retry-After when sending again too soon", async () => {
    // given
    const user = withFakeTime();
    sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);
    api.use(
      refuse("post", "/identity/sign-in-links", 429, "identity.link.too_soon", {
        params: { retryAfter: 5 },
      }),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));

    // then
    expect(await screen.findByRole("button", { name: "Send again in 5 seconds" })).toBeDefined();
  });

  it("says it couldn't send the link again, in the card", async () => {
    // given
    const user = withFakeTime();
    sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);
    api.use(refuse("post", "/identity/sign-in-links", 503, "server.error", { traceId: TRACE_ID }));

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));

    // then
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't send the link. Try again.")).toBeDefined();
    expect(within(alert).getByText(TRACE_ID.slice(0, 8))).toBeDefined();
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Send again" })).toHaveProperty("disabled", false);
  });

  it("says no account uses the email when sending again finds none", async () => {
    // given
    const user = withFakeTime();
    sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "email", code: "identity.email.unknown", params: {} }],
      }),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));

    // then
    const alert = await screen.findByRole("alert");
    expect(
      within(alert).getByText("No account uses this email. Check it, or ask whoever invited you."),
    ).toBeDefined();
  });

  it("goes back with the address kept when you use a different email", async () => {
    // given
    sendLinks();
    openSignIn();
    const user = await askForLink("ana@casa.pt");

    // when
    await user.click(await screen.findByRole("button", { name: "Use a different email" }));

    // then
    const field = await screen.findByLabelText("Email");
    expect(field).toHaveProperty("value", "ana@casa.pt");
    await waitFor(() => expect(document.activeElement).toBe(field));
  });

  it("doesn't say your session ended again once you've asked for a link", async () => {
    // given
    sendLinks();
    openSignIn("/sign-in?ended");
    const user = await askForLink("ana@casa.pt");

    // when
    await user.click(await screen.findByRole("button", { name: "Use a different email" }));

    // then
    await screen.findByLabelText("Email");
    expect(screen.queryByText("Your session ended. Sign in again.")).toBeNull();
  });

  it("counts down from 60 when too soon comes without its seconds", async () => {
    // given
    api.use(refuse("post", "/identity/sign-in-links", 429, "identity.link.too_soon"));
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByRole("button", { name: "Send again in 60 seconds" })).toBeDefined();
  });

  it("keeps the address and the countdown when you change language while checking", async () => {
    // given
    sendLinks();
    openSignIn();
    const user = await askForLink("ana@casa.pt");
    await screen.findByRole("heading", { name: "Check your email" });

    // when
    await user.click(screen.getByRole("button", { name: "Português" }));

    // then
    expect(await screen.findByRole("heading", { name: "Veja o seu email" })).toBeDefined();
    expect(
      screen.getByText(
        "Enviámos um link de entrada para ana@casa.pt. Funciona durante 15 minutos.",
      ),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: /^Enviar de novo daqui a \d+ segundos$/ }),
    ).toBeDefined();
  });

  it("announces the countdown again when you send again", async () => {
    // given
    const user = withFakeTime();
    sendLinks();
    openSignIn();
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(1);

    // then
    expect(document.querySelector("[aria-live=polite]")?.textContent).toBe(
      "Send again in 60 seconds",
    );
  });

  it("shows in Portuguese", async () => {
    // given
    await changeLanguage("pt");
    sendLinks();
    openSignIn();
    expect(await screen.findByRole("heading", { name: "Entrar no lume" })).toBeDefined();
    const user = userEvent.setup();

    // when
    await user.type(screen.getByLabelText("Email"), "ana@casa.pt");
    await user.click(screen.getByRole("button", { name: "Enviar link por email" }));

    // then
    expect(await screen.findByRole("heading", { name: "Veja o seu email" })).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Enviar de novo daqui a 60 segundos" }),
    ).toBeDefined();
  });

  it("says under the card that signing in accepts the terms and the DPA, linking them and the privacy policy in new tabs", async () => {
    // when
    openSignIn();

    // then
    const line = await screen.findByText(/By signing in, you accept the/);
    expect(line.textContent).toBe(
      "By signing in, you accept the Terms of service and the Data processing agreement. Privacy policy.",
    );
    expect(legalLinks()).toEqual([
      ["Terms of service", "https://lumeserve.com/en/terms", "_blank"],
      ["Data processing agreement", "https://lumeserve.com/en/data-processing-agreement", "_blank"],
      ["Privacy policy", "https://lumeserve.com/en/privacy", "_blank"],
    ]);
  });

  it("links the legal texts in Portuguese when the page is in Portuguese", async () => {
    // given
    openSignIn();
    await screen.findByRole("heading", { name: "Sign in to lume" });
    const user = userEvent.setup();

    // when
    await user.click(screen.getByRole("button", { name: "Português" }));

    // then
    const line = await screen.findByText(/Ao entrar, aceita os/);
    expect(line.textContent).toBe(
      "Ao entrar, aceita os Termos de serviço e o Acordo de tratamento de dados. Política de privacidade.",
    );
    expect(screen.getByRole("link", { name: "Termos de serviço" }).getAttribute("href")).toBe(
      "https://lumeserve.com/pt/terms",
    );
    expect(
      screen.getByRole("link", { name: "Acordo de tratamento de dados" }).getAttribute("href"),
    ).toBe("https://lumeserve.com/pt/data-processing-agreement");
    expect(screen.getByRole("link", { name: "Política de privacidade" }).getAttribute("href")).toBe(
      "https://lumeserve.com/pt/privacy",
    );
  });

  it("links the legal texts while you check your email", async () => {
    // given
    sendLinks();
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    await screen.findByRole("heading", { name: "Check your email" });
    expect(legalLinks()).toHaveLength(3);
  });

  it("changes the language from the links below the card", async () => {
    // given
    const user = userEvent.setup();
    openSignIn();
    await screen.findByRole("heading", { name: "Sign in to lume" });

    // when
    await user.click(screen.getByRole("button", { name: "Português" }));

    // then
    expect(await screen.findByRole("heading", { name: "Entrar no lume" })).toBeDefined();
    expect(localStorage.getItem("lume.language")).toBe("pt");
    await waitFor(() => expect(document.title).toBe("Entrar · lume"));
  });

  it("sends the agent's request with the link, and keeps it in the address", async () => {
    // given
    const sent = sendLinks();
    const { router } = openSignIn(`/sign-in?authorization=${AUTHORIZATION_ID}`);

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(sent).toEqual([{ email: "ana@casa.pt", authorization: AUTHORIZATION_ID }]);
    expect(router.state.location.href).toBe(`/sign-in?authorization=${AUTHORIZATION_ID}`);
  });

  it("sends the agent's request again, and keeps it in the address when you use a different email", async () => {
    // given
    const user = withFakeTime();
    const sent = sendLinks();
    const { router } = openSignIn(`/sign-in?authorization=${AUTHORIZATION_ID}`);
    await askForLink("ana@casa.pt", user);
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await waitSeconds(60);

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    await user.click(screen.getByRole("button", { name: "Use a different email" }));

    // then
    expect(await screen.findByRole("heading", { name: "Sign in to lume" })).toBeDefined();
    expect(sent).toEqual([
      { email: "ana@casa.pt", authorization: AUTHORIZATION_ID },
      { email: "ana@casa.pt", authorization: AUTHORIZATION_ID },
    ]);
    expect(router.state.location.href).toBe(`/sign-in?authorization=${AUTHORIZATION_ID}`);
  });

  it("ignores an authorization that isn't a UUID", async () => {
    // given
    const sent = sendLinks();
    openSignIn("/sign-in?authorization=not-a-uuid");

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(sent).toEqual([{ email: "ana@casa.pt" }]);
  });

  it("sends you to the connect page when you're signed in already and the address has an authorization", async () => {
    // given
    answerAuthorization();

    // when
    const { router } = renderRoute(`/sign-in?authorization=${AUTHORIZATION_ID}`, {
      as: aPerson(),
    });

    // then
    await waitFor(() =>
      expect(router.state.location.href).toBe(`/connect?authorization=${AUTHORIZATION_ID}`),
    );
  });

  it("sends you to / when you're signed in already and the authorization isn't a UUID", async () => {
    // when
    const { router } = renderRoute("/sign-in?authorization=not-a-uuid", { as: aPerson() });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });
});

const TOKEN = "a-sign-in-token";

function openLink({ as }: { as?: Person } = {}) {
  return renderRoute(`/sign-in#token=${TOKEN}`, { as });
}

function signIns(answers: (() => Response | Promise<Response>)[] = []) {
  const sent: { body: unknown; address: string }[] = [];
  const world: { address: () => string } = { address: () => "" };
  api.use(
    http.post(`${API_URL}/identity/sessions`, async ({ request }) => {
      sent.push({ body: await request.json(), address: world.address() });
      const next = answers[sent.length - 1];
      return next ? next() : new HttpResponse(null, { status: 204 });
    }),
  );
  return { sent, world };
}

async function neverAnswer(): Promise<Response> {
  await delay("infinite");
  return new HttpResponse(null);
}

describe("opening the email's link", () => {
  it("takes the token out of the address, sends it once, clears the cache and goes to /", async () => {
    // given
    const { sent, world } = signIns();
    api.use(answer("get", "/identity/me", aMe()), answer("get", "/accounts", aPageOf([])));

    // when
    const { router, queryClient } = openLink();
    world.address = () => router.history.location.href;
    queryClient.setQueryData(["someone else's"], "data");

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(sent).toEqual([{ body: { token: TOKEN }, address: "/sign-in" }]);
    expect(queryClient.getQueryData(["someone else's"])).toBeUndefined();
  });

  it("signs you in again when you're signed in already", async () => {
    // given
    const { sent } = signIns();

    // when
    const { router } = openLink({ as: aPerson() });

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("shows the spinner only after 300 ms", async () => {
    // given
    withFakeTime();
    signIns([neverAnswer]);
    openLink();
    const status = await screen.findByRole("status");
    expect(status.textContent).toBe("");

    // when
    act(() => vi.advanceTimersByTime(300));

    // then
    expect(screen.getByRole("status").textContent).toBe("Signing you in…");
  });

  it("says the link no longer works, with its title focused, and asks for your email", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));

    // when
    openLink();

    // then
    const title = await screen.findByRole("heading", {
      level: 1,
      name: "This link no longer works",
    });
    expect(
      screen.getByText("Sign-in links work once, and only for a while. Ask for a new one."),
    ).toBeDefined();
    expect(screen.getByLabelText("Email")).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it("sends a new link from the dead link's page, and a different email goes back to signing in", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));
    sendLinks();
    openLink();
    await screen.findByRole("heading", { name: "This link no longer works" });

    // when
    const user = await askForLink("ana@casa.pt");
    await screen.findByRole("heading", { name: "Check your email" });
    await user.click(screen.getByRole("button", { name: "Use a different email" }));

    // then
    expect(await screen.findByRole("heading", { name: "Sign in to lume" })).toBeDefined();
    expect(screen.getByLabelText("Email")).toHaveProperty("value", "ana@casa.pt");
  });

  it("says it couldn't sign you in when the API doesn't answer, with no reference", async () => {
    // given
    api.use(noAnswer("post", "/identity/sessions"));

    // when
    openLink();

    // then
    const title = await screen.findByRole("heading", { level: 1, name: "Couldn't sign you in" });
    expect(screen.getByText("Check your connection and try again.")).toBeDefined();
    expect(screen.queryByText(/Reference/)).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it.each([
    ["while signing you in", neverAnswer, "Signing you in…"],
    ["when it couldn't sign you in", () => HttpResponse.error(), "Couldn't sign you in"],
  ])("links the legal texts %s", async (_, answerOf, shows) => {
    // given
    signIns([answerOf]);

    // when
    openLink();

    // then
    expect(await screen.findByText(shows)).toBeDefined();
    expect(legalLinks()).toHaveLength(3);
  });

  it("says it couldn't sign you in on a 5xx, with the reference", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 503, "server.error", { traceId: TRACE_ID }));

    // when
    openLink();

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't sign you in" })).toBeDefined();
    expect(screen.getByText(TRACE_ID.slice(0, 8))).toBeDefined();
  });

  it("sends the same token again on Try again", async () => {
    // given
    const { sent } = signIns([() => HttpResponse.error()]);
    api.use(answer("get", "/identity/me", aMe()), answer("get", "/accounts", aPageOf([])));
    const { router } = openLink();
    const user = userEvent.setup();

    // when
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(sent.map(({ body }) => body)).toEqual([{ token: TOKEN }, { token: TOKEN }]);
  });

  it("shows signing in in Portuguese", async () => {
    // given
    await changeLanguage("pt");
    withFakeTime();
    signIns([neverAnswer]);
    openLink();
    await screen.findByRole("status");

    // when
    act(() => vi.advanceTimersByTime(300));

    // then
    expect(screen.getByRole("status").textContent).toBe("A entrar…");
  });

  it("says the link no longer works in Portuguese", async () => {
    // given
    await changeLanguage("pt");
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));

    // when
    openLink();

    // then
    expect(await screen.findByRole("heading", { name: "Este link já não funciona" })).toBeDefined();
    expect(
      screen.getByText(
        "Os links de entrada funcionam uma vez, e só durante algum tempo. Peça um novo.",
      ),
    ).toBeDefined();
  });

  it("says it couldn't sign you in in Portuguese", async () => {
    // given
    await changeLanguage("pt");
    api.use(noAnswer("post", "/identity/sessions"));

    // when
    openLink();

    // then
    expect(await screen.findByRole("heading", { name: "Não foi possível entrar" })).toBeDefined();
    expect(screen.getByText("Verifique a ligação e tente de novo.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeDefined();
  });

  it("sends a link opened in a tab already on the sign-in page", async () => {
    // given
    const { sent } = signIns();
    api.use(answer("get", "/identity/me", aMe()), answer("get", "/accounts", aPageOf([])));
    const { router } = openSignIn();
    await screen.findByRole("heading", { name: "Sign in to lume" });
    api.use(answer("get", "/identity/me", aMe()));

    // when
    await act(() => router.navigate({ href: `/sign-in#token=${TOKEN}` }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(sent.map(({ body }) => body)).toEqual([{ token: TOKEN }]);
  });

  it("keeps the dead link's page when you change language, signed in already", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));
    const { router } = openLink({ as: aPerson() });
    await screen.findByRole("heading", { name: "This link no longer works" });
    const user = userEvent.setup();

    // when
    await user.click(screen.getByRole("button", { name: "Português" }));

    // then
    expect(await screen.findByRole("heading", { name: "Este link já não funciona" })).toBeDefined();
    expect(router.state.location.pathname).toBe("/sign-in");
  });

  it("keeps the authorization in the address when it takes the token out, and lands on the connect page", async () => {
    // given
    const { sent, world } = signIns();
    api.use(answer("get", "/identity/me", aMe()), answer("get", "/accounts", aPageOf([])));
    answerAuthorization();

    // when
    const { router } = renderRoute(`/sign-in?authorization=${AUTHORIZATION_ID}#token=${TOKEN}`);
    world.address = () => router.history.location.href;

    // then
    await waitFor(() =>
      expect(router.state.location.href).toBe(`/connect?authorization=${AUTHORIZATION_ID}`),
    );
    expect(sent).toEqual([
      { body: { token: TOKEN }, address: `/sign-in?authorization=${AUTHORIZATION_ID}` },
    ]);
  });

  it("sends the agent's request with a new link from the dead link's page", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));
    const sent = sendLinks();
    const { router } = renderRoute(`/sign-in?authorization=${AUTHORIZATION_ID}#token=${TOKEN}`);
    await screen.findByRole("heading", { name: "This link no longer works" });

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(sent).toEqual([{ email: "ana@casa.pt", authorization: AUTHORIZATION_ID }]);
    expect(router.state.location.href).toBe(`/sign-in?authorization=${AUTHORIZATION_ID}`);
  });
});
