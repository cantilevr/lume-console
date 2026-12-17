import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { aWine } from "../../../builders/wine";
import { loadWine, useReloadWine, useWine, wineQuery } from "@/features/cellar/api/use-wine";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, refuse } from "@/platform/testing/api";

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

describe("useWine", () => {
  it("gives the wine as cellar's model, keeping the API's answer in the cache", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({
      status: "PUBLISHED",
      producer: "Niepoort",
      name: { pt: "Redoma", en: "Redoma" },
      region: "Douro",
      grapes: ["Rabigato"],
      vintage: 2021,
      alcohol: 130,
      notes: { pt: "Fresco" },
      offers: [
        {
          id: "offer-1",
          label: { pt: "Garrafa" },
          price: { cents: 2450, currency: "EUR" },
          units: 1,
          volumeMl: 750,
        },
      ],
      photoUrl: "http://files.lume.test/photo.png",
      sheetUrl: "http://files.lume.test/sheet.pdf",
      missing: [],
      version: 5,
    });
    api.use(answer("get", `/accounts/${accountId}/cellar/wines/${wine.id}`, wine));
    const queryClient = aQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useWine(accountId, wine.id), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual({
        wine: {
          id: wine.id,
          producer: "Niepoort",
          name: { pt: "Redoma", en: "Redoma" },
          region: "Douro",
          grapes: ["Rabigato"],
          vintage: 2021,
          alcohol: 130,
          notes: { pt: "Fresco" },
          offers: [
            {
              id: "offer-1",
              label: { pt: "Garrafa" },
              price: { cents: 2450, currency: "EUR" },
              units: 1,
              volumeMl: 750,
            },
          ],
          photoUrl: "http://files.lume.test/photo.png",
          sheetUrl: "http://files.lume.test/sheet.pdf",
          status: "PUBLISHED",
          missing: [],
          version: 5,
        },
        isGone: false,
      }),
    );
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(wine);
  });
});

describe("useReloadWine", () => {
  it("reads the wine afresh, and gives it as cellar's model", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 1 });
    const latest = aWine({ ...wine, producer: "Niepoort", version: 2 });
    api.use(answer("get", `/accounts/${accountId}/cellar/wines/${wine.id}`, latest));
    const queryClient = aQueryClient();
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={routerShowing(children)} />
      </QueryClientProvider>
    );
    const { result } = renderHook(() => useReloadWine(accountId, wine.id), { wrapper });
    await waitFor(() => expect(result.current).not.toBeNull());

    // when
    const reloaded = await act(() => result.current());

    // then
    expect(reloaded).toEqual(latest);
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(latest);
  });
});

function routerShowing(children: ReactNode) {
  const root = createRootRoute({ component: () => children });
  return createRouter({ routeTree: root, history: createMemoryHistory() });
}
