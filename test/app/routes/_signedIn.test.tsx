import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { aPageOf } from "@test/builders/account";
import { aMe } from "@test/builders/identity";
import { aPerson } from "@test/builders/people";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { describe, expect, it, onTestFinished } from "vitest";
import { PENDING_MIN_MS, PENDING_MS } from "@/platform/loading/use-delayed-pending";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function watchSpinner() {
  let shownAt: number | null = null;
  let hiddenAt: number | null = null;

  const observer = new MutationObserver(() => {
    const shown = document.querySelector("[role=status]") !== null;
    if (shown && shownAt === null) shownAt = performance.now();
    if (!shown && shownAt !== null && hiddenAt === null) hiddenAt = performance.now();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  onTestFinished(() => observer.disconnect());

  return () => (shownAt !== null && hiddenAt !== null ? hiddenAt - shownAt : null);
}

function answerNoAccounts() {
  api.use(answer("get", "/accounts", aPageOf([])));
}

function holdMe() {
  const held = answerOnRelease("get", "/identity/me", aMe());
  api.use(held.handler);
  return held.release;
}

describe("the signed-in layout", () => {
  it("sends you to /sign-in when you aren't signed in", async () => {
    // given
    answerNoAccounts();
    api.use(refuse("get", "/identity/me", 401, "auth.required"));

    // when
    const { router } = renderRoute("/");

    // then
    await waitFor(() => expect(router.state.location.href).toBe("/sign-in"));
  });

  it("sends you to /sign-in?ended on a 401 once you have answered", async () => {
    // given
    const { router, queryClient } = renderRoute("/", { as: aPerson() });
    await waitFor(() => expect(router.state.status).toBe("idle"));
    api.use(refuse("get", "/identity/me", 401, "auth.required"));

    // when
    await queryClient.refetchQueries({ queryKey: getGetMeQueryKey() });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/sign-in"));
    expect(router.state.location.searchStr).toMatch(/^\?ended/);
    expect(queryClient.getQueryData(getGetMeQueryKey())).toBeUndefined();
    expect(Sentry.getIsolationScope().getUser()).toEqual({});
  });

  it("tells Sentry who you are, by your id only", async () => {
    // given
    const me = aMe();

    // when
    const { router } = renderRoute("/", { as: aPerson({ me }) });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(Sentry.getIsolationScope().getUser()).toEqual({ id: me.id });
  });

  it("switches to your language once you are known", async () => {
    // given
    const me = aMe({ language: "pt" });

    // when
    const { router } = renderRoute("/", { as: aPerson({ me }) });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("shows a blank page for the first 300 ms of opening", async () => {
    // given
    answerNoAccounts();
    holdMe();
    const opened = performance.now();

    // when
    renderRoute("/");
    await screen.findByRole("status");

    // then
    expect(performance.now() - opened).toBeGreaterThanOrEqual(PENDING_MS);
  });

  it("shows the spinner from 300 ms until you are known", async () => {
    // given
    answerNoAccounts();
    const release = holdMe();

    // when
    const { router } = renderRoute("/");
    expect(await screen.findByRole("status")).toBeDefined();
    release();

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("keeps the spinner for at least 500 ms once shown", async () => {
    // given
    answerNoAccounts();
    const release = holdMe();
    const shownFor = watchSpinner();
    renderRoute("/");
    await screen.findByRole("status");

    // when
    release();

    // then
    await waitFor(() => expect(shownFor()).not.toBeNull());
    expect(shownFor()).toBeGreaterThanOrEqual(PENDING_MIN_MS - 1);
  });

  it("shows Couldn't reach lume when you get no answer", async () => {
    // given
    answerNoAccounts();
    api.use(noAnswer("get", "/identity/me"));

    // when
    renderRoute("/");

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
    expect(screen.getByText("Check your connection and try again.")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows Couldn't reach lume on a 5xx", async () => {
    // given
    answerNoAccounts();
    api.use(refuse("get", "/identity/me", 500, "server.error"));

    // when
    renderRoute("/");

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });

  it("loads you again on Try again", async () => {
    // given
    answerNoAccounts();
    const user = userEvent.setup();
    api.use(noAnswer("get", "/identity/me"));
    const { router } = renderRoute("/");
    const tryAgain = await screen.findByRole("button", { name: "Try again" });
    api.use(answer("get", "/identity/me", aMe()));

    // when
    await user.click(tryAgain);

    // then
    await waitFor(() => expect(screen.queryByText("Couldn't reach lume")).toBeNull());
    expect(router.state.status).toBe("idle");
  });
});
