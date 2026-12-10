import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useAddWine } from "@/features/cellar/api/use-add-wine";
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

  it("loads the account's wines and their counts again before it's done, so the next page shows the wine", async () => {
    // given
    const accountId = crypto.randomUUID();
    const added = aWine({ producer: "Niepoort" });
    const { result, queryClient } = await renderAdd(accountId);
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, { ...aPageOf([]), total: 0 }));
    await queryClient.fetchInfiniteQuery(wines);
    await queryClient.fetchQuery(wineCountsQuery(accountId));
    api.use(
      answer("post", `/accounts/${accountId}/cellar/wines`, added),
      answer("get", `/accounts/${accountId}/cellar/wines`, { ...aPageOf([added]), total: 1 }),
    );

    // when
    await act(() => result.current.run(newWine));

    // then
    expect(queryClient.getQueryData(wines.queryKey)?.pages[0].items).toEqual([added]);
    expect(queryClient.getQueryData(wineCountsQuery(accountId).queryKey)).toEqual({
      published: 1,
      drafts: 1,
    });
  });
});
