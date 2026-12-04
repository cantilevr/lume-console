import { LumeApiError } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";

type Keyed = { queryKey: readonly unknown[] };

const anAccount = /^\/accounts\/[^/]+$/;

export function isAccessChanged(error: unknown) {
  return (
    error instanceof LumeApiError &&
    error.status === 403 &&
    (error.code === "access.denied" || error.code === "product.off")
  );
}

export function reloadAccessOn403(
  error: unknown,
  queryClient: QueryClient,
  onAccessChanged: () => void,
  query?: Keyed,
) {
  if (!isAccessChanged(error) || (query && isAnAccount(query))) return;
  void reloadAccounts(queryClient, onAccessChanged);
}

async function reloadAccounts(queryClient: QueryClient, onAccessChanged: () => void) {
  await queryClient.refetchQueries({ predicate: isAnAccount, type: "all" });
  onAccessChanged();
}

function isAnAccount(query: Keyed) {
  const [key] = query.queryKey;
  return typeof key === "string" && anAccount.test(key);
}
