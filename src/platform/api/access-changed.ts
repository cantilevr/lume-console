import { LumeApiError } from "@cantilevr/lume-api-client";
import type { QueryClient, QueryMeta } from "@tanstack/react-query";

type Meta = { meta?: QueryMeta };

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
  onAccessChanged: (changed: boolean) => void,
  query?: Meta,
) {
  if (!isAccessChanged(error) || (query && isAnAccount(query))) return;
  void reloadAccounts(queryClient, onAccessChanged);
}

async function reloadAccounts(
  queryClient: QueryClient,
  onAccessChanged: (changed: boolean) => void,
) {
  const before = accountsIn(queryClient);
  await queryClient.refetchQueries({ predicate: isAnAccount, type: "all" });
  const after = accountsIn(queryClient);

  onAccessChanged(
    [...after].some(([hash, state]) => {
      const was = before.get(hash);
      return was?.data !== state.data || was?.status !== state.status;
    }),
  );
}

function accountsIn(queryClient: QueryClient) {
  return new Map(
    queryClient
      .getQueryCache()
      .findAll({ predicate: isAnAccount })
      .map((query) => [query.queryHash, { data: query.state.data, status: query.state.status }]),
  );
}

function isAnAccount(query: Meta) {
  return query.meta?.isAccount === true;
}
