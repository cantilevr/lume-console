import { QueryClientProvider } from "@tanstack/react-query";
import {
  type AnyRouter,
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useRemoveWine } from "@/features/cellar/api/use-remove-wine";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, API_URL, refuse } from "@/platform/testing/api";

async function renderRemove(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  let router: AnyRouter | undefined;
  const wrapper = ({ children }: { children: ReactNode }) => {
    router ??= routerShowing(children);
    return (
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    );
  };

  const { result } = renderHook(() => useRemoveWine(accountId, wineId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());

  return { result, queryClient, router: router as AnyRouter };
}

function routerShowing(children: ReactNode) {
  const root = createRootRoute({ component: () => children });
  return createRouter({ routeTree: root, history: createMemoryHistory() });
}

function removes(accountId: string, wineId: string) {
  const sent: string[] = [];
  api.use(
    http.delete(`${API_URL}/accounts/${accountId}/cellar/wines/${wineId}`, ({ request }) => {
      sent.push(new URL(request.url).search);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return sent;
}

describe("useRemoveWine", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderRemove(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:wines:remove");
  });

  it("sends the version, loads the account's wines again, goes to Wines, and forgets the wine", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 3 });
    const { result, queryClient, router } = await renderRemove(accountId, wine.id);
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([wine])));
    await queryClient.infiniteQuery(wines);
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    const sent = removes(accountId, wine.id);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])));

    // when
    await act(() => result.current.run(3));

    // then
    expect(sent).toEqual(["?version=3"]);
    expect(queryClient.getQueryData(wines.queryKey)?.pages[0].items).toEqual([]);
    expect(router.state.location.pathname).toBe(`/accounts/${accountId}/cellar/wines`);
    expect(queryClient.getQueryState(wineQuery(accountId, wine.id).queryKey)).toBeUndefined();
  });

  it("loads the wine again when it changed elsewhere", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 3 });
    const changed = { ...wine, producer: "Niepoort", version: 4 };
    const { result, queryClient } = await renderRemove(accountId, wine.id);
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    api.use(answer("get", path, wine));
    await queryClient.query(wineQuery(accountId, wine.id));
    api.use(refuse("delete", path, 409, "conflict.stale"), answer("get", path, changed));

    // when
    const removal = act(() => result.current.run(3));

    // then
    await expect(removal).rejects.toMatchObject({ code: "conflict.stale" });
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(changed);
  });

  it("loads the account's wines and the wine again when it's gone", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine();
    const { result, queryClient } = await renderRemove(accountId, wine.id);
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const wines = winesQuery(accountId);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([wine])));
    await queryClient.infiniteQuery(wines);
    api.use(answer("get", path, wine));
    await queryClient.query(wineQuery(accountId, wine.id));
    api.use(
      refuse("delete", path, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])),
    );

    // when
    const removal = act(() => result.current.run(wine.version));

    // then
    await expect(removal).rejects.toMatchObject({ code: "cellar.wine.not_found" });
    expect(queryClient.getQueryData(wines.queryKey)?.pages[0].items).toEqual([]);
    expect(queryClient.getQueryState(wineQuery(accountId, wine.id).queryKey)?.status).toBe("error");
  });
});
