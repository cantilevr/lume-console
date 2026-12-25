import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { useChangeMyLanguage } from "@/features/identity/api/use-change-my-language";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, API_URL, refuse } from "@/platform/testing/api";
import { Toaster } from "@/ui/sonner";

async function renderUseChangeMyLanguage() {
  const onSessionEnded = vi.fn();
  const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
  const me = aMe({ language: "en" });
  queryClient.setQueryData(getGetMeQueryKey(), me);

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={routerShowing(children)} />
      <Toaster />
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useChangeMyLanguage(), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
  return { result, queryClient, me, onSessionEnded };
}

function routerShowing(children: ReactNode) {
  const root = createRootRoute({ component: () => children });
  return createRouter({ routeTree: root, history: createMemoryHistory() });
}

afterEach(() => {
  toast.dismiss();
});

describe("useChangeMyLanguage", () => {
  it("is held by anyone signed in", async () => {
    // when
    const { result } = await renderUseChangeMyLanguage();

    // then
    expect(result.current.permission).toBe("identity:me:change-language");
  });

  it("puts you, as the API answers, in the cache", async () => {
    // given
    const { result, queryClient, me } = await renderUseChangeMyLanguage();
    api.use(answer("patch", "/identity/me", { ...me, language: "pt" }));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(queryClient.getQueryData(getGetMeQueryKey())).toEqual({ ...me, language: "pt" });
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("keeps you as you were in the cache, and the language you had, when it fails", async () => {
    // given
    const { result, queryClient, me } = await renderUseChangeMyLanguage();
    api.use(refuse("patch", "/identity/me", 500, "server.error"));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(queryClient.getQueryData(getGetMeQueryKey())).toEqual(me);
    expect(i18next.resolvedLanguage).toBe("en");
    expect(await screen.findByText("Couldn't change the language. Try again.")).toBeDefined();
  });

  it("sends nothing for the language you already have", async () => {
    // given
    const sent: unknown[] = [];
    api.use(
      http.patch(`${API_URL}/identity/me`, () => {
        sent.push("a change");
        return HttpResponse.json({});
      }),
    );
    const { result } = await renderUseChangeMyLanguage();

    // when
    await act(() => result.current.run("en"));

    // then
    expect(sent).toEqual([]);
  });

  it("sends nothing while another change is still being saved", async () => {
    // given
    const sent: unknown[] = [];
    let answer: () => void = () => undefined;
    api.use(
      http.patch(`${API_URL}/identity/me`, async ({ request }) => {
        sent.push(await request.json());
        await new Promise<void>((resolve) => (answer = resolve));
        return HttpResponse.json({ ...aMe(), language: "pt" });
      }),
    );
    const { result } = await renderUseChangeMyLanguage();
    const first = act(() => result.current.run("pt"));
    await waitFor(() => expect(result.current.pending).toBe(true));

    // when
    await act(() => result.current.run("en"));

    // then
    answer();
    await first;
    expect(sent).toEqual([{ language: "pt" }]);
  });

  it("switches back and leaves a 401 to the session's end, with no toast", async () => {
    // given
    const { result, onSessionEnded } = await renderUseChangeMyLanguage();
    api.use(refuse("patch", "/identity/me", 401, "auth.required"));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(i18next.resolvedLanguage).toBe("en");
    await waitFor(() =>
      expect(screen.queryByText("Couldn't change the language. Try again.")).toBeNull(),
    );
  });
});
