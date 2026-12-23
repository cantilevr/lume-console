import { getListWinesQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { answerWineCounts } from "../../../builders/wine";
import {
  loadWineCounts,
  useWineCounts,
  wineCountsQuery,
} from "@/features/cellar/api/use-wine-counts";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL, refuse } from "@/platform/testing/api";

function recordAsked(accountId: string, totals: Record<string, number | null>) {
  const asked: string[] = [];
  api.use(
    http.get(`${API_URL}/accounts/${accountId}/cellar/wines`, ({ request }) => {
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
    const accountId = crypto.randomUUID();
    const asked = recordAsked(accountId, { PUBLISHED: 12, DRAFT: 3 });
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

  it("loads into the cache without throwing when a count can't load", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));
    const queryClient = aQueryClient();

    // when
    await loadWineCounts(queryClient, accountId);

    // then
    expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.status).toBe("error");
  });

  it("fails when the API answers without the count asked for", async () => {
    // given
    const accountId = crypto.randomUUID();
    recordAsked(accountId, { PUBLISHED: null, DRAFT: null });
    const queryClient = aQueryClient();

    // when
    await loadWineCounts(queryClient, accountId);

    // then
    expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.status).toBe("error");
  });

  it("is marked stale when every wine list is invalidated", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(answerWineCounts(accountId));
    const queryClient = aQueryClient();
    await loadWineCounts(queryClient, accountId);

    // when
    await queryClient.invalidateQueries({ queryKey: getListWinesQueryKey(accountId) });

    // then
    expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.isInvalidated).toBe(
      true,
    );
  });
});
