import {
  type AuthorizationResponse,
  getAuthorization,
  getGetAuthorizationQueryKey,
  LumeApiError,
} from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import type { Authorization } from "@/features/identity/model/authorization";

function authorizationQuery(id: string) {
  return queryOptions({
    queryKey: getGetAuthorizationQueryKey(id),
    queryFn: ({ signal }) => getAuthorization(id, { signal }),
    select: authorizationOf,
  });
}

function authorizationOf(authorization: AuthorizationResponse): Authorization {
  const { id, clientId, clientKind, clientName, redirectHost, expiresAt } = authorization;
  return { id, clientId, clientKind, clientName, redirectHost, expiresAt };
}

export function isAuthorizationId(id: unknown): id is string {
  return z.uuid().safeParse(id).success;
}

export function signInHrefFor(authorizationId: string) {
  return `/sign-in?authorization=${authorizationId}`;
}

export function landingAfterSignIn(authorizationId: string | undefined) {
  return authorizationId
    ? ({ to: "/connect", search: { authorization: authorizationId } } as const)
    : ({ to: "/" } as const);
}

export function loadAuthorization(queryClient: QueryClient, id: string) {
  return queryClient.query({ ...authorizationQuery(id), staleTime: "static" });
}

export function useAuthorization(id: string) {
  return useSuspenseQuery(authorizationQuery(id)).data;
}

const goneCodes: string[] = [
  "identity.authorization.not_found",
  "identity.authorization.expired",
  "identity.authorization.answered",
];

export function isGoneAuthorization(error: unknown) {
  return error instanceof LumeApiError && goneCodes.includes(error.code);
}
