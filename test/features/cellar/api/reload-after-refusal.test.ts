import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { reloadAfterRefusal } from "@/features/cellar/api/reload-after-refusal";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, refuse } from "@/platform/testing/api";

function aRefusal(code: string) {
  return new LumeApiError({ status: 409, code, params: {}, fields: [], traceId: null });
}

async function loaded(accountId: string, wine = aWine()) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;

  api.use(answer("get", path, wine));
  api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([wine])));
  await queryClient.query(wineQuery(accountId, wine.id));
  await queryClient.infiniteQuery(winesQuery(accountId));

  return { queryClient, wine, path };
}

describe("reloadAfterRefusal", () => {
  it.each(["conflict.stale", "cellar.wine.incomplete"])(
    "loads the wine again on %s",
    async (code) => {
      // given
      const accountId = crypto.randomUUID();
      const { queryClient, wine, path } = await loaded(accountId);
      const changed = { ...wine, producer: "Niepoort", version: wine.version + 1 };
      api.use(answer("get", path, changed));

      // when
      await reloadAfterRefusal(queryClient, accountId, wine.id, aRefusal(code));

      // then
      expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(changed);
    },
  );

  it("loads the account's wines and the wine again when it's gone", async () => {
    // given
    const accountId = crypto.randomUUID();
    const { queryClient, wine, path } = await loaded(accountId);
    api.use(
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])),
    );

    // when
    await reloadAfterRefusal(queryClient, accountId, wine.id, aRefusal("cellar.wine.not_found"));

    // then
    expect(queryClient.getQueryData(winesQuery(accountId).queryKey)?.pages[0].items).toEqual([]);
    expect(queryClient.getQueryState(wineQuery(accountId, wine.id).queryKey)?.status).toBe("error");
  });

  it("loads nothing again on any other failure", async () => {
    // given
    const accountId = crypto.randomUUID();
    const { queryClient, wine } = await loaded(accountId);
    const fetched = queryClient.getQueryState(
      wineQuery(accountId, wine.id).queryKey,
    )?.dataUpdatedAt;

    // when
    await reloadAfterRefusal(queryClient, accountId, wine.id, aRefusal("server.error"));

    // then
    expect(queryClient.getQueryState(wineQuery(accountId, wine.id).queryKey)?.dataUpdatedAt).toBe(
      fetched,
    );
  });
});
