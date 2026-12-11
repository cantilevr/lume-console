import { describe, expect, it, vi } from "vitest";
import { aWine } from "../../../builders/wine";
import { loadWine, wineQuery } from "@/features/cellar/api/use-wine";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, refuse } from "@/platform/testing/api";

function aQueryClient() {
  return makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
}

describe("loadWine", () => {
  it("refuses an id that isn't a wine's as not found, calling nothing", async () => {
    // when
    const loading = loadWine(aQueryClient(), crypto.randomUUID(), "not-a-wine");

    // then
    await expect(loading).rejects.toMatchObject({ isNotFound: true });
  });

  it("loads a wine that failed last time again, rather than serving it from the cache", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine();
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const queryClient = aQueryClient();
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    api.use(refuse("get", path, 404, "cellar.wine.not_found"));
    await queryClient.refetchQueries({ queryKey: wineQuery(accountId, wine.id).queryKey });

    // when
    const loading = loadWine(queryClient, accountId, wine.id);

    // then
    await expect(loading).rejects.toMatchObject({ code: "cellar.wine.not_found" });
  });

  it("serves a wine it has from the cache", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine();
    const queryClient = aQueryClient();
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);

    // when
    await loadWine(queryClient, accountId, wine.id);

    // then
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(wine);
  });
});
