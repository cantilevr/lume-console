import type { WineResponsePage } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useWines, winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, apiUrl } from "@/platform/testing/api";

const accountId = crypto.randomUUID();

function recordAsked(pages: Record<string, WineResponsePage>) {
  const asked: string[] = [];
  api.use(
    http.get(`${apiUrl}/accounts/${accountId}/cellar/wines`, ({ request }) => {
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
  it("reads the first 50 wines, with their count", async () => {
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
  });

  it("reads only the wines of the status asked for", async () => {
    // given
    const asked = recordAsked({ first: aPageOf([aWine()]) });

    // when
    await aQueryClient().fetchInfiniteQuery(winesQuery(accountId, "PUBLISHED"));

    // then
    expect(asked).toEqual(["limit=50&count=true&status=PUBLISHED"]);
  });

  it("reads the next page of a status with the same status", async () => {
    // given
    const asked = recordAsked({
      first: aPageOf([aWine()], "next-page"),
      "next-page": aPageOf([aWine()]),
    });

    // when
    await aQueryClient().fetchInfiniteQuery({ ...winesQuery(accountId, "DRAFT"), pages: 2 });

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
    await aQueryClient().fetchInfiniteQuery({ ...winesQuery(accountId), pages: 2 });

    // then
    expect(asked).toEqual(["limit=50&count=true", "limit=50&count=false&after=next-page"]);
  });
});
