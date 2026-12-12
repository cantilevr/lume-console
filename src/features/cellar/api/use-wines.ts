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

export type WineFilterValues = Pick<ListWinesParams, "status" | "producer" | "region" | "grape">;

export function filterTextOf(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export function hasFilters(filters: WineFilterValues) {
  return Object.values(filters).some((value) => value !== undefined);
}

function definedOf(filters: WineFilterValues): WineFilterValues {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined));
}

export function winesQuery(accountId: string, given: WineFilterValues = {}) {
  const filters = definedOf(given);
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

export function loadWines(queryClient: QueryClient, accountId: string, filters?: WineFilterValues) {
  const query = winesQuery(accountId, filters);
  const stale = queryClient.getQueryState(query.queryKey)?.isInvalidated;
  return stale ? queryClient.fetchInfiniteQuery(query) : queryClient.ensureInfiniteQueryData(query);
}

export function useWines(accountId: string, filters?: WineFilterValues) {
  const query = useSuspenseInfiniteQuery(winesQuery(accountId, filters));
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
