import { getGetMeQueryKey, getMe, LumeApiError } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";

export function meQuery() {
  return queryOptions({
    queryKey: getGetMeQueryKey(),
    queryFn: ({ signal }) => getMe({ signal }),
  });
}

export function useMe() {
  return useSuspenseQuery(meQuery()).data;
}

export async function isSignedIn(queryClient: QueryClient) {
  try {
    await queryClient.query({ ...meQuery(), staleTime: "static" });
    return true;
  } catch (error) {
    if (error instanceof LumeApiError) return false;
    throw error;
  }
}
