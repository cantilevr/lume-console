import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { useSignOut } from "@/features/identity/api/use-sign-out";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";

function renderUseSignOut() {
  const onSessionEnded = vi.fn();
  const queryClient = makeQueryClient({ onSessionEnded, onAccessChanged: vi.fn() });
  queryClient.setQueryData(getGetMeQueryKey(), aMe());
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSignOut(), { wrapper });
  return { result, queryClient, onSessionEnded };
}

describe("useSignOut", () => {
  it("is held by anyone signed in", () => {
    // when
    const { result } = renderUseSignOut();

    // then
    expect(result.current.permission).toBe("identity:sessions:end");
  });

  it("ends the session with DELETE /identity/sessions/current and clears the cache", async () => {
    // given
    let ended = false;
    api.use(
      http.delete(`${apiUrl}/identity/sessions/current`, () => {
        ended = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { result, queryClient } = renderUseSignOut();

    // when
    await act(() => result.current.run());

    // then
    expect(ended).toBe(true);
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  it.each([
    ["answers 401", refuse("delete", "/identity/sessions/current", 401, "auth.required")],
    ["answers a 5xx", refuse("delete", "/identity/sessions/current", 500, "server.error")],
    ["gets no answer", noAnswer("delete", "/identity/sessions/current")],
  ])(
    "clears the cache all the same when it %s, without ending the session itself",
    async (_, failure) => {
      // given
      api.use(failure);
      const { result, queryClient, onSessionEnded } = renderUseSignOut();

      // when
      await act(() => result.current.run());

      // then
      expect(queryClient.getQueryCache().getAll()).toEqual([]);
      expect(onSessionEnded).not.toHaveBeenCalled();
    },
  );
});
