import type { WineResponsePage } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { loadWines, useWines, winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answerOnRelease, api, API_URL } from "@/platform/testing/api";

const accountId = crypto.randomUUID();

function recordAsked(pages: Record<string, WineResponsePage>) {
  const asked: string[] = [];
  api.use(
    http.get(`${API_URL}/accounts/${accountId}/cellar/wines`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(query.toString());
      return HttpResponse.json(pages[query.get("after") ?? "first"]);
    }),
  );

  return asked;
}

function aQueryClient() {
  return makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
}

describe("useWines", () => {
  it("reads the first 50 wines, with their count, as cellar's model, keeping the API's pages in the cache", async () => {
    // given
    const wine = aWine();
    const asked = recordAsked({ first: { ...aPageOf([wine]), total: 128 } });
    const queryClient = aQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useWines(accountId), { wrapper });

    // then
    await waitFor(() => expect(result.current.wines).toEqual([wine]));
    expect(result.current.total).toBe(128);
    expect(asked).toEqual(["limit=50&count=true"]);
    expect(queryClient.getQueryData(winesQuery(accountId).queryKey)?.pages[0]).toEqual({
      ...aPageOf([wine]),
      total: 128,
    });
  });

  it("has no list, and is changing, before its first answer", async () => {
    // given
    const { release, handler } = answerOnRelease(
      "get",
      `/accounts/${accountId}/cellar/wines`,
      aPageOf([aWine()]),
    );
    api.use(handler);
    const queryClient = aQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useWines(accountId), { wrapper });

    // then
    expect(result.current.hasList).toBe(false);
    expect(result.current.isChanging).toBe(true);
    release();
    await waitFor(() => expect(result.current.hasList).toBe(true));
    expect(result.current.isChanging).toBe(false);
  });

  it("reads only the wines of the status asked for", async () => {
    // given
    const asked = recordAsked({ first: aPageOf([aWine()]) });

    // when
    await aQueryClient().infiniteQuery(winesQuery(accountId, { status: "PUBLISHED" }));

    // then
    expect(asked).toEqual(["limit=50&count=true&status=PUBLISHED"]);
  });

  it("reads only the wines of the producer, region and grape asked for, leaving out those not set", async () => {
    // given
    const asked = recordAsked({ first: aPageOf([aWine()]) });

    // when
    await aQueryClient().infiniteQuery(
      winesQuery(accountId, {
        producer: "Quinta do Crasto",
        region: undefined,
        grape: "Touriga Nacional",
      }),
    );

    // then
    expect(asked).toEqual(["limit=50&count=true&producer=Quinta+do+Crasto&grape=Touriga+Nacional"]);
  });

  it("reads the next page of a status with the same status", async () => {
    // given
    const asked = recordAsked({
      first: aPageOf([aWine()], "next-page"),
      "next-page": aPageOf([aWine()]),
    });

    // when
    await aQueryClient().infiniteQuery({
      ...winesQuery(accountId, { status: "DRAFT" }),
      pages: 2,
    });

    // then
    expect(asked).toEqual([
      "limit=50&count=true&status=DRAFT",
      "limit=50&count=false&after=next-page&status=DRAFT",
    ]);
  });

  it("reads the next page after the last one, without the count", async () => {
    // given
    const asked = recordAsked({
      first: { ...aPageOf([aWine()], "next-page"), total: 2 },
      "next-page": aPageOf([aWine()]),
    });

    // when
    await aQueryClient().infiniteQuery({ ...winesQuery(accountId), pages: 2 });

    // then
    expect(asked).toEqual(["limit=50&count=true", "limit=50&count=false&after=next-page"]);
  });

  it("loads the wines again on opening once they were marked stale, never showing the ones cached", async () => {
    // given
    const queryClient = aQueryClient();
    const wine = aWine();
    recordAsked({ first: { ...aPageOf([]), total: 0 } });
    await loadWines(queryClient, accountId);
    await queryClient.invalidateQueries({ queryKey: winesQuery(accountId).queryKey });
    const asked = recordAsked({ first: { ...aPageOf([wine]), total: 1 } });

    // when
    await loadWines(queryClient, accountId);

    // then
    const wines = queryClient.getQueryData(winesQuery(accountId).queryKey);
    expect(wines?.pages[0].items).toEqual([wine]);
    expect(asked).toEqual(["limit=50&count=true"]);
  });

  it("opens with the wines cached while they aren't marked stale", async () => {
    // given
    const queryClient = aQueryClient();
    const wine = aWine();
    recordAsked({ first: aPageOf([wine]) });
    await loadWines(queryClient, accountId);
    const asked = recordAsked({ first: aPageOf([]) });

    // when
    await loadWines(queryClient, accountId);

    // then
    const wines = queryClient.getQueryData(winesQuery(accountId).queryKey);
    expect(wines?.pages[0].items).toEqual([wine]);
    expect(asked).toEqual([]);
  });
});
