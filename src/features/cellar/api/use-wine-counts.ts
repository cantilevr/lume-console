import { getListWinesQueryKey, listWines } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useQuery } from "@tanstack/react-query";
import type { WineStatus } from "./use-wines";

export type WineCounts =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; published: number; drafts: number };

async function countOf(accountId: string, status: WineStatus, signal: AbortSignal) {
  const page = await listWines(accountId, { status, limit: 1, count: true }, { signal });
  return page.total ?? 0;
}

export function wineCountsQuery(accountId: string) {
  return queryOptions({
    queryKey: [...getListWinesQueryKey(accountId), "counts"],
    queryFn: async ({ signal }) => {
      const [published, drafts] = await Promise.all([
        countOf(accountId, "PUBLISHED", signal),
        countOf(accountId, "DRAFT", signal),
      ]);
      return { published, drafts };
    },
  });
}

export function loadWineCounts(queryClient: QueryClient, accountId: string) {
  return queryClient.prefetchQuery(wineCountsQuery(accountId));
}

export function useWineCounts(accountId: string): WineCounts {
  const query = useQuery({ ...wineCountsQuery(accountId), retryOnMount: false });
  switch (query.status) {
    case "pending":
      return { status: "loading" };
    case "error":
      return { status: "failed" };
    case "success":
      return { status: "loaded", ...query.data };
    default:
      return query satisfies never;
  }
}
