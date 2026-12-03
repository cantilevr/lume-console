import { getGetMeQueryKey, LumeApiError } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";

export function isSignedOut(error: unknown) {
  return error instanceof LumeApiError && error.status === 401 && error.code === "auth.required";
}

export function keepYouWhileOpen(queryClient: QueryClient) {
  queryClient.setQueryDefaults(getGetMeQueryKey(), { gcTime: Infinity });
}

export function endSessionOn401(
  error: unknown,
  queryClient: QueryClient,
  onSessionEnded: () => void,
) {
  if (!isSignedOut(error) || !hasMeAnswered(queryClient)) return;
  queryClient.clear();
  onSessionEnded();
}

function hasMeAnswered(queryClient: QueryClient) {
  return queryClient.getQueryData(getGetMeQueryKey()) !== undefined;
}
