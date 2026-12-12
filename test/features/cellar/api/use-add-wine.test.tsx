import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useAddWine } from "@/features/cellar/api/use-add-wine";
import { suggestionsQuery } from "@/features/cellar/api/use-suggestions";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { wineCountsQuery } from "@/features/cellar/api/use-wine-counts";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

const newWine = {
  producer: "Niepoort",
  name: null,
  region: null,
  grapes: [],
  vintage: null,
  alcohol: null,
  notes: null,
  offers: [],
};

async function renderAdd(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useAddWine(accountId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
  return { result, queryClient };
}

describe("useAddWine", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderAdd(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:wines:add");
  });

  it("puts the answer in the cache as that wine, so its page opens without loading it", async () => {
    // given
    const accountId = crypto.randomUUID();
    const added = aWine({ producer: "Niepoort" });
    const { result, queryClient } = await renderAdd(accountId);
    api.use(answer("post", `/accounts/${accountId}/cellar/wines`, added));

    // when
    await act(() => result.current.run(newWine));

    // then
    expect(queryClient.getQueryData(wineQuery(accountId, added.id).queryKey)).toEqual(added);
  });

  it("marks the account's wines, their counts and the suggestions stale", async () => {
    // given
    const accountId = crypto.randomUUID();
    const added = aWine({ producer: "Niepoort" });
    const { result, queryClient } = await renderAdd(accountId);
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, { ...aPageOf([]), total: 0 }));
    await queryClient.fetchInfiniteQuery(wines);
    await queryClient.fetchQuery(wineCountsQuery(accountId));
    const suggestions = suggestionsQuery(accountId, "producer", "Nie");
    queryClient.setQueryData(suggestions.queryKey, { values: [] });
    api.use(answer("post", `/accounts/${accountId}/cellar/wines`, added));

    // when
    await act(() => result.current.run(newWine));

    // then
    expect(queryClient.getQueryState(wines.queryKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(suggestions.queryKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.isInvalidated).toBe(
      true,
    );
  });
});
