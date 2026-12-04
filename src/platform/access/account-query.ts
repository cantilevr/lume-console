import { getAccount, getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { queryOptions } from "@tanstack/react-query";

export function accountQuery(accountId: string) {
  return queryOptions({
    queryKey: getGetAccountQueryKey(accountId),
    queryFn: ({ signal }) => getAccount(accountId, { signal }),
    meta: { isAccount: true },
  });
}
