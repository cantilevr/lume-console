import { changeMe, getGetMeQueryKey, getMe } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { aMe } from "../../builders/identity";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, apiUrl, refuse } from "@/platform/testing/api";

const sent: Sentry.ErrorEvent[] = [];

beforeAll(() => {
  Sentry.init({
    dsn: "https://public@o0.ingest.de.sentry.io/0",
    defaultIntegrations: false,
    beforeSend: (event) => {
      sent.push(event);
      return null;
    },
  });
});

describe("makeQueryClient", () => {
  it("ends the session when a query gets a 401 once you have answered", async () => {
    // given
    const onSessionEnded = vi.fn();
    const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    api.use(refuse("get", "/identity/me", 401, "auth.required"));

    // when
    const query = queryClient.fetchQuery({ queryKey: ["me again"], queryFn: () => getMe() });

    // then
    await expect(query).rejects.toThrow();
    expect(onSessionEnded).toHaveBeenCalledOnce();
  });

  it("ends the session when an action gets a 401 once you have answered", async () => {
    // given
    const onSessionEnded = vi.fn();
    const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    api.use(refuse("patch", "/identity/me", 401, "auth.required"));
    const action = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => changeMe({ language: "en" }) });

    // when
    const running = action.execute(undefined);

    // then
    await expect(running).rejects.toThrow();
    expect(onSessionEnded).toHaveBeenCalledOnce();
  });

  it("leaves a 401 on an action that ends the session itself to that action", async () => {
    // given
    const onSessionEnded = vi.fn();
    const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    api.use(refuse("patch", "/identity/me", 401, "auth.required"));
    const action = queryClient.getMutationCache().build(queryClient, {
      mutationFn: () => changeMe({ language: "en" }),
      meta: { endsSession: true },
    });

    // when
    const running = action.execute(undefined);

    // then
    await expect(running).rejects.toThrow();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it("sends an answer Console couldn't read to Sentry", async () => {
    // given
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    api.use(http.get(`${apiUrl}/identity/me`, () => HttpResponse.text("not JSON")));

    // when
    const query = queryClient.fetchQuery({ queryKey: getGetMeQueryKey(), queryFn: () => getMe() });

    // then
    await expect(query).rejects.toThrow("client.api.unexpected");
    await Sentry.flush();
    expect(sent).toHaveLength(1);
  });

  it("leaves a 5xx to the API", async () => {
    // given
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    sent.length = 0;
    api.use(refuse("get", "/identity/me", 500, "server.error"));

    // when
    const query = queryClient.fetchQuery({ queryKey: getGetMeQueryKey(), queryFn: () => getMe() });

    // then
    await expect(query).rejects.toThrow("server.error");
    await Sentry.flush();
    expect(sent).toEqual([]);
  });
});
