import type { Permission } from "@cantilevr/lume-api-client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { accountQuery } from "./account-query";
import { isHeld } from "./held";

export function useAccess() {
  const { accountId } = useParams({ strict: false });
  const { data: account } = useQuery({
    ...accountQuery(accountId ?? ""),
    enabled: accountId !== undefined,
  });
  return { can: (permission: Permission) => isHeld(permission, account) };
}
