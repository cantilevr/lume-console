import { getListWinesQueryKey, listWines } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useQuery } from "@tanstack/react-query";
import type { WineStatus } from "@/features/cellar/model/wine";

export type WineCounts =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; published: number; drafts: number };

async function countOf(accountId: string, status: WineStatus, signal: AbortSignal) {
  const page = await listWines(accountId, { status, limit: 1, count: true }, { signal });
  if (page.total === null) throw new Error("The wines' count was asked for, and none came");
  return page.total;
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

export async function loadWineCounts(queryClient: QueryClient, accountId: string) {
  await queryClient.query(wineCountsQuery(accountId)).catch(() => undefined);
}

export function useWineCounts(accountId: string): WineCounts {
  const query = useQuery({ ...wineCountsQuery(accountId), retryOnMount: false });
  if (query.data) return { status: "loaded", ...query.data };
  if (query.errorUpdateCount > 0) return { status: "failed" };
  return { status: "loading" };
}
