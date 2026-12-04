import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { changeLanguage } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";

function openSignIn(path = "/sign-in") {
  api.use(refuse("get", "/identity/me", 401, "auth.required"));
  return renderRoute(path);
}

function sendLinks() {
  const sent: unknown[] = [];
  api.use(
    http.post(`${apiUrl}/identity/sign-in-links`, async ({ request }) => {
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

function waitSeconds(seconds: number) {
  for (let second = 0; second < seconds; second++) act(() => vi.advanceTimersByTime(1000));
}

afterEach(() => {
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
    const { router } = renderRoute("/sign-in", { as: aMe() });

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
    api.use(refuse("post", "/identity/sign-in-links", 500, "server.error", { traceId }));
    openSignIn();

    // when
    await askForLink("ana@casa.pt");

    // then
    expect(await screen.findByText("Couldn't send the link. Try again.")).toBeDefined();
    expect(screen.getByText(traceId.slice(0, 8))).toBeDefined();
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
    waitSeconds(59);
    expect(screen.getByRole("button", { name: "Send again in 1 second" })).toBeDefined();
    waitSeconds(1);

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
    waitSeconds(60);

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
    waitSeconds(60);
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
    waitSeconds(60);
    api.use(refuse("post", "/identity/sign-in-links", 503, "server.error", { traceId }));

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));

    // then
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't send the link. Try again.")).toBeDefined();
    expect(within(alert).getByText(traceId.slice(0, 8))).toBeDefined();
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
    waitSeconds(60);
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
    waitSeconds(60);

    // when
    await user.click(screen.getByRole("button", { name: "Send again" }));
    await screen.findByRole("button", { name: "Send again in 60 seconds" });
    waitSeconds(1);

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
});
