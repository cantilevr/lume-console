import { getListWinesQueryKey, listWines, type WineResponsePage } from "@cantilevr/lume-api-client";
import {
  type InfiniteData,
  infiniteQueryOptions,
  keepPreviousData,
  type QueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { wineOf } from "./use-wine";
import type { WineFilterValues, WineStatus } from "@/features/cellar/model/wine";

const PAGE_SIZE = 50;

type After = string | undefined;

const firstPage: After = undefined;

export function wineStatusOf(value: unknown): WineStatus | undefined {
  return value === "DRAFT" || value === "PUBLISHED" ? value : undefined;
}

export function filterTextOf(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export function hasFilters(filters: WineFilterValues) {
  return Object.values(filters).some((value) => value !== undefined);
}

export function wineFiltersOf(search: Record<string, unknown>): WineFilterValues {
  return {
    status: wineStatusOf(search.status),
    producer: filterTextOf(search.producer),
    region: filterTextOf(search.region),
    grape: filterTextOf(search.grape),
  };
}

export function winesQuery(accountId: string, filters: WineFilterValues = {}) {
  return infiniteQueryOptions({
    queryKey: getListWinesQueryKey(accountId, { limit: PAGE_SIZE, count: true, ...filters }),
    queryFn: ({ pageParam, signal }) =>
      listWines(
        accountId,
        { limit: PAGE_SIZE, count: pageParam === firstPage, after: pageParam, ...filters },
        { signal },
      ),
    initialPageParam: firstPage,
    getNextPageParam: (page): After => page.next ?? undefined,
  });
}

export async function loadWines(
  queryClient: QueryClient,
  accountId: string,
  filters?: WineFilterValues,
) {
  const query = winesQuery(accountId, filters);
  const stale = queryClient.getQueryState(query.queryKey)?.isInvalidated;
  await (stale
    ? queryClient.infiniteQuery(query)
    : queryClient.infiniteQuery({ ...query, staleTime: "static" }));
}

function pagesOf(data: InfiniteData<WineResponsePage, string | undefined>) {
  return data.pages.map((page) => ({ ...page, items: page.items.map(wineOf) }));
}

export function useWines(accountId: string, filters?: WineFilterValues) {
  const query = useInfiniteQuery({
    ...winesQuery(accountId, filters),
    select: pagesOf,
    placeholderData: keepPreviousData,
    throwOnError: (_error, failed) => failed.state.data === undefined,
  });
  const pages = query.data ?? [];
  const wines = pages.flatMap((page) => page.items);

  return {
    wines,
    hasList: pages.length > 0,
    isChanging: query.isPlaceholderData || pages.length === 0,
    total: pages[0]?.total ?? wines.length,
    hasMore: query.hasNextPage,
    loadMore: () => void query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
    loadMoreFailure: query.isFetchNextPageError ? query.error : null,
  };
}
