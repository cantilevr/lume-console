import { getListWinesQueryKey, getSuggestQueryKey } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";

export function reloadWineLists(queryClient: QueryClient, accountId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: getListWinesQueryKey(accountId),
      refetchType: "all",
    }),
    markSuggestionsStale(queryClient, accountId),
  ]);
}

export function markSuggestionsStale(queryClient: QueryClient, accountId: string) {
  return queryClient.invalidateQueries({
    queryKey: getSuggestQueryKey(accountId),
    refetchType: "none",
  });
}
