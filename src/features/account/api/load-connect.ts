import type { QueryClient } from "@tanstack/react-query";
import { loadMyAccounts } from "./use-my-accounts";
import type { ConnectRequest, ConnectSearch } from "@/features/account/model/connect";
import { isAuthorizationId, loadAuthorization } from "@/features/identity";

export function connectRequestOf({ authorization, error }: ConnectSearch): ConnectRequest {
  if (error !== undefined) return { kind: "invalid" };
  if (!isAuthorizationId(authorization)) return { kind: "gone" };
  return { kind: "pending", authorizationId: authorization };
}

export async function loadConnect(queryClient: QueryClient, request: ConnectRequest) {
  if (request.kind !== "pending") return;
  await Promise.all([
    loadAuthorization(queryClient, request.authorizationId),
    loadMyAccounts(queryClient),
  ]);
}
