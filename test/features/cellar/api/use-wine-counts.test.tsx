import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  loadWineCounts,
  useWineCounts,
  wineCountsQuery,
} from "@/features/cellar/api/use-wine-counts";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, apiUrl, refuse } from "@/platform/testing/api";

const accountId = crypto.randomUUID();

function recordAsked(totals: Record<string, number>) {
  const asked: string[] = [];
  api.use(
    http.get(`${apiUrl}/accounts/${accountId}/cellar/wines`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(query.toString());
      return HttpResponse.json({ items: [], next: null, total: totals[query.get("status") ?? ""] });
    }),
  );
  return asked;
}

function aQueryClient() {
  return makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
}

describe("useWineCounts", () => {
  it("counts the published wines and the drafts, asking for one of each", async () => {
    // given
    const asked = recordAsked({ PUBLISHED: 12, DRAFT: 3 });
    const queryClient = aQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useWineCounts(accountId), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual({ status: "loaded", published: 12, drafts: 3 }),
    );
    expect(asked.sort()).toEqual([
      "status=DRAFT&limit=1&count=true",
      "status=PUBLISHED&limit=1&count=true",
    ]);
  });

  it("loads into the cache without throwing when a count can't load, and reads as failed", async () => {
    // given
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));
    const queryClient = aQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    // when
    await loadWineCounts(queryClient, accountId);
    const { result } = renderHook(() => useWineCounts(accountId), { wrapper });

    // then
    expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.status).toBe("error");
    expect(result.current).toEqual({ status: "failed" });
  });

  it("sits under the wine list's key, so invalidating every wine list reloads it", () => {
    // when
    const { queryKey } = wineCountsQuery(accountId);

    // then
    expect(queryKey[0]).toBe(`/accounts/${accountId}/cellar/wines`);
  });
});
