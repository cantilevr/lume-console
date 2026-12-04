import type { Permission } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { accountQuery } from "./account-query";
import { isHeld } from "./held";

export class NoAccess extends Error {}

export async function needs(queryClient: QueryClient, accountId: string, permission: Permission) {
  const account = await queryClient.ensureQueryData(accountQuery(accountId));
  if (!isHeld(permission, account)) throw new NoAccess(permission);
}

export function isNoAccess(error: unknown): error is NoAccess {
  return error instanceof NoAccess;
}
