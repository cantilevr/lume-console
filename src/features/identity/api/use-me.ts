import { getGetMeQueryKey, getMe } from "@cantilevr/lume-api-client";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

export function meQuery() {
  return queryOptions({
    queryKey: getGetMeQueryKey(),
    queryFn: ({ signal }) => getMe({ signal }),
  });
}

export function useMe() {
  return useSuspenseQuery(meQuery()).data;
}
