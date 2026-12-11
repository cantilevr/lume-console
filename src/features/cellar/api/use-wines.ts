import {
  getListWinesQueryKey,
  listWines,
  type ListWinesParams,
  type OfferResponse,
  type WineResponse,
} from "@cantilevr/lume-api-client";
import {
  infiniteQueryOptions,
  type QueryClient,
  useSuspenseInfiniteQuery,
} from "@tanstack/react-query";

export type Wine = WineResponse;

export type Offer = OfferResponse;

export type WineStatus = "DRAFT" | "PUBLISHED";

const pageSize = 50;

type After = string | undefined;

const firstPage: After = undefined;

export function wineStatusOf(value: unknown): WineStatus | undefined {
  return value === "DRAFT" || value === "PUBLISHED" ? value : undefined;
}

export function winesQuery(accountId: string, status?: WineStatus) {
  const filters: ListWinesParams = status ? { status } : {};
  return infiniteQueryOptions({
    queryKey: getListWinesQueryKey(accountId, { limit: pageSize, count: true, ...filters }),
    queryFn: ({ pageParam, signal }) =>
      listWines(
        accountId,
        { limit: pageSize, count: pageParam === firstPage, after: pageParam, ...filters },
        { signal },
      ),
    initialPageParam: firstPage,
    getNextPageParam: (page): After => page.next ?? undefined,
  });
}

export function loadWines(queryClient: QueryClient, accountId: string, status?: WineStatus) {
  const query = winesQuery(accountId, status);
  const stale = queryClient.getQueryState(query.queryKey)?.isInvalidated;
  return stale ? queryClient.fetchInfiniteQuery(query) : queryClient.ensureInfiniteQueryData(query);
}

export function useWines(accountId: string, status?: WineStatus) {
  const query = useSuspenseInfiniteQuery(winesQuery(accountId, status));
  const wines = query.data.pages.flatMap((page) => page.items);
  return {
    wines,
    total: query.data.pages[0].total ?? wines.length,
    hasMore: query.hasNextPage,
    loadMore: () => void query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
    loadMoreFailure: query.isFetchNextPageError ? query.error : null,
  };
}
