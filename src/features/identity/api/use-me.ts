import { getGetMeQueryKey, getMe, LumeApiError, type MeResponse } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import type { Me } from "@/features/identity/model/me";

export function meQuery() {
  return queryOptions({
    queryKey: getGetMeQueryKey(),
    queryFn: ({ signal }) => getMe({ signal }),
    select: meOf,
  });
}

export function meOf({ id, email, name, language }: MeResponse): Me {
  return { id, email, name, language };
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
