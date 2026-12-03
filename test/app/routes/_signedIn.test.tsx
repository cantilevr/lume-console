import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { aMe } from "../../builders/identity";
import { api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function answerMeAfter(ms: number) {
  api.use(
    http.get(`${apiUrl}/identity/me`, async () => {
      await delay(ms);
      return HttpResponse.json(aMe());
    }),
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
    const { router, queryClient } = renderRoute("/", { as: aMe() });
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
    const { router } = renderRoute("/", { as: me });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(Sentry.getIsolationScope().getUser()).toEqual({ id: me.id });
  });

  it("switches to your language once you are known", async () => {
    // given
    const me = aMe({ language: "pt" });

    // when
    const { router } = renderRoute("/", { as: me });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("shows a blank page for the first 300 ms of opening", async () => {
    // given
    answerMeAfter(1000);

    // when
    renderRoute("/");
    await sleep(200);

    // then
    expect(screen.queryByRole("status")).toBeNull();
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

    // when
    renderRoute("/");
    await screen.findByRole("status");
    await sleep(250);

    // then
    expect(screen.queryByRole("status")).not.toBeNull();
  });
});
