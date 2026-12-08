import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { aMe } from "../../builders/identity";
import { aPerson } from "../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function answerMeAfter(ms: number) {
  api.use(
    http.get(`${apiUrl}/identity/me`, async () => {
      await delay(ms);
      return HttpResponse.json(aMe());
    }),
  );
}

function watchSpinner() {
  let shownAt: number | null = null;
  let hiddenAt: number | null = null;
  const observer = new MutationObserver(() => {
    const shown = document.querySelector("[role=status]") !== null;
    if (shown && shownAt === null) shownAt = performance.now();
    if (!shown && shownAt !== null && hiddenAt === null) hiddenAt = performance.now();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return {
    shownFor: () => (shownAt !== null && hiddenAt !== null ? hiddenAt - shownAt : null),
    stop: () => observer.disconnect(),
  };
}

describe("the signed-in layout", () => {
  it("sends you to /sign-in when you aren't signed in", async () => {
    // given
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
    answerMeAfter(1000);
    const opened = performance.now();

    // when
    renderRoute("/");
    await screen.findByRole("status");

    // then
    expect(performance.now() - opened).toBeGreaterThanOrEqual(300);
  });

  it("shows the spinner from 300 ms until you are known", async () => {
    // given
    answerMeAfter(600);

    // when
    const { router } = renderRoute("/");

    // then
    expect(await screen.findByRole("status")).toBeDefined();
    await waitFor(() => expect(router.state.status).toBe("idle"), { timeout: 2000 });
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("keeps the spinner for at least 500 ms once shown", async () => {
    // given
    answerMeAfter(350);
    const spinner = watchSpinner();

    // when
    renderRoute("/");
    await waitFor(() => expect(spinner.shownFor()).not.toBeNull());

    // then
    expect(spinner.shownFor() ?? 0).toBeGreaterThanOrEqual(500);
    spinner.stop();
  });

  it("shows Couldn't reach lume when you get no answer", async () => {
    // given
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
    api.use(refuse("get", "/identity/me", 500, "server.error"));

    // when
    renderRoute("/");

    // then
    expect(await screen.findByRole("heading", { name: "Couldn't reach lume" })).toBeDefined();
  });

  it("loads you again on Try again", async () => {
    // given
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
