import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { reloadWineLists } from "@/features/cellar/api/reload-wine-lists";
import { suggestionsQuery } from "@/features/cellar/api/use-suggestions";
import { wineCountsQuery } from "@/features/cellar/api/use-wine-counts";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

describe("reloadWineLists", () => {
  it("loads the account's wines and their counts again, though no page shows them", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine();
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, { ...aPageOf([]), total: 0 }));
    await queryClient.infiniteQuery(winesQuery(accountId));
    await queryClient.query(wineCountsQuery(accountId));
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, { ...aPageOf([wine]), total: 1 }));

    // when
    await reloadWineLists(queryClient, accountId);

    // then
    expect(queryClient.getQueryData(winesQuery(accountId).queryKey)?.pages[0].items).toEqual([
      wine,
    ]);
    expect(queryClient.getQueryData(wineCountsQuery(accountId).queryKey)).toEqual({
      published: 1,
      drafts: 1,
    });
  });

  it("marks the account's suggestions stale, without asking for them again", async () => {
    // given
    const accountId = crypto.randomUUID();
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const suggestions = suggestionsQuery(accountId, "producer", "Qu");
    queryClient.setQueryData(suggestions.queryKey, { values: ["Quinta do Crasto"] });

    // when
    await reloadWineLists(queryClient, accountId);

    // then
    expect(queryClient.getQueryState(suggestions.queryKey)?.isInvalidated).toBe(true);
  });
});
