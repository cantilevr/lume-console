import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, screen } from "@testing-library/react";
import i18next from "i18next";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { useChangeMyLanguage } from "@/features/identity/api/use-change-my-language";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, refuse } from "@/platform/testing/api";
import { Toaster } from "@/ui/sonner";

function renderUseChangeMyLanguage() {
  const onSessionEnded = vi.fn();
  const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
  const me = aMe({ language: "en" });
  queryClient.setQueryData(getGetMeQueryKey(), me);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useChangeMyLanguage(), { wrapper });
  return { result, queryClient, me, onSessionEnded };
}

describe("useChangeMyLanguage", () => {
  it("is held by anyone signed in", () => {
    // when
    const { result } = renderUseChangeMyLanguage();

    // then
    expect(result.current.permission).toBe("identity:me:change-language");
  });

  it("puts you, as the API answers, in the cache", async () => {
    // given
    const { result, queryClient, me } = renderUseChangeMyLanguage();
    api.use(answer("patch", "/identity/me", { ...me, language: "pt" }));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(queryClient.getQueryData(getGetMeQueryKey())).toEqual({ ...me, language: "pt" });
    expect(i18next.resolvedLanguage).toBe("pt");
  });

  it("keeps you as you were in the cache, and the language you had, when it fails", async () => {
    // given
    const { result, queryClient, me } = renderUseChangeMyLanguage();
    api.use(refuse("patch", "/identity/me", 500, "server.error"));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(queryClient.getQueryData(getGetMeQueryKey())).toEqual(me);
    expect(i18next.resolvedLanguage).toBe("en");
    expect(await screen.findByText("Couldn't change the language. Try again.")).toBeDefined();
  });

  it("leaves a 401 to the session's end, with no toast", async () => {
    // given
    const { result, onSessionEnded } = renderUseChangeMyLanguage();
    api.use(refuse("patch", "/identity/me", 401, "auth.required"));

    // when
    await act(() => result.current.run("pt"));

    // then
    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(screen.queryByText("Couldn't change the language. Try again.")).toBeNull();
  });
});
