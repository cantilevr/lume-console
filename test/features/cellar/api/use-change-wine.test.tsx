import { LumeApiError } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useChangeWine } from "@/features/cellar/api/use-change-wine";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { accountQuery } from "@/platform/access/account-query";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, refuse } from "@/platform/testing/api";

const change = {
  producer: "Niepoort",
  name: null,
  region: null,
  grapes: [],
  vintage: null,
  alcohol: null,
  notes: null,
  offers: [],
  version: 1,
};

async function renderChange(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  queryClient.setQueryData(accountQuery(accountId).queryKey, anAccount({ id: accountId }));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={routerShowing(children)} />
    </QueryClientProvider>
  );

  const { result } = renderHook(() => useChangeWine(accountId, wineId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());

  return { result, queryClient };
}

function routerShowing(children: ReactNode) {
  const root = createRootRoute({ component: () => children });
  return createRouter({ routeTree: root, history: createMemoryHistory() });
}

describe("useChangeWine", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderChange(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:wines:change");
  });

  it("puts the answer in the cache as the wine, and loads the account's wines again before it's done, and gives it back as cellar's model", async () => {
    // given
    const accountId = crypto.randomUUID();
    const changed = aWine({ producer: "Niepoort", version: 2 });
    const { result, queryClient } = await renderChange(accountId, changed.id);
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([aWine()])));
    await queryClient.infiniteQuery(wines);
    api.use(
      answer("put", `/accounts/${accountId}/cellar/wines/${changed.id}`, changed),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([changed])),
    );

    // when
    const mapped = await act(() => result.current.run(change));

    // then
    expect(mapped).toEqual(changed);
    expect(queryClient.getQueryData(wineQuery(accountId, changed.id).queryKey)).toEqual(changed);
    expect(queryClient.getQueryData(wines.queryKey)?.pages[0].items).toEqual([changed]);
  });

  it("names what's missing in the refusal of a change that leaves a published wine incomplete", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wineId = crypto.randomUUID();
    const { result } = await renderChange(accountId, wineId);
    api.use(
      refuse(
        "put",
        `/accounts/${accountId}/cellar/wines/${wineId}`,
        422,
        "cellar.wine.incomplete",
        {
          params: { missing: ["producer", "offers"] },
        },
      ),
    );

    // when
    const refusal = await act(() => result.current.run(change).catch((error: unknown) => error));

    // then
    expect(refusal).toBeInstanceOf(LumeApiError);
    expect((refusal as LumeApiError).params).toEqual({
      missing: ["producer", "offers"],
      fields: "the producer and a format",
    });
  });

  it("loads the account's wines, and the wine, again when the wine is gone", async () => {
    // given
    const accountId = crypto.randomUUID();
    const gone = aWine();
    const { result, queryClient } = await renderChange(accountId, gone.id);
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([gone])));
    await queryClient.infiniteQuery(wines);
    api.use(
      refuse("put", `/accounts/${accountId}/cellar/wines/${gone.id}`, 404, "cellar.wine.not_found"),
      refuse("get", `/accounts/${accountId}/cellar/wines/${gone.id}`, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])),
    );
    queryClient.setQueryData(wineQuery(accountId, gone.id).queryKey, gone);

    // when
    await act(() => result.current.run(change).catch(() => undefined));

    // then
    expect(queryClient.getQueryData(wines.queryKey)?.pages[0].items).toEqual([]);
    expect(queryClient.getQueryState(wineQuery(accountId, gone.id).queryKey)?.status).toBe("error");
  });
});
