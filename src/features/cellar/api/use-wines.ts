import { getListWinesQueryKey, listWines } from "@cantilevr/lume-api-client";
import {
  infiniteQueryOptions,
  type QueryClient,
  useSuspenseInfiniteQuery,
} from "@tanstack/react-query";

const pageSize = 50;

type After = string | undefined;

const firstPage: After = undefined;

export function winesQuery(accountId: string) {
  return infiniteQueryOptions({
    queryKey: getListWinesQueryKey(accountId, { limit: pageSize, count: true }),
    queryFn: ({ pageParam, signal }) =>
      listWines(
        accountId,
        { limit: pageSize, count: pageParam === firstPage, after: pageParam },
        { signal },
      ),
    initialPageParam: firstPage,
    getNextPageParam: (page): After => page.next ?? undefined,
  });
}

export function loadWines(queryClient: QueryClient, accountId: string) {
  return queryClient.ensureInfiniteQueryData(winesQuery(accountId));
}

export function useWines(accountId: string) {
  const { data } = useSuspenseInfiniteQuery(winesQuery(accountId));
  return data.pages.flatMap((page) => page.items);
}
