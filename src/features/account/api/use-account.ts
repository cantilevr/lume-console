import {
  type AccountResponse,
  getListMyAccountsQueryKey,
  LumeApiError,
  schemas,
} from "@cantilevr/lume-api-client";
import { type QueryClient, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { Account } from "@/features/account/model/account";
import { forgetLastAccount, rememberLastAccount } from "@/features/account/storage/last-account";
import { accountQuery } from "@/platform/access/account-query";

export function accountOf(account: AccountResponse): Account {
  const { id, name, address, logoUrl, whatsapp, languages, products, version } = account;
  return { id, name, address, logoUrl, whatsapp, languages, products, version };
}

export function useAccount(accountId: string) {
  return useSuspenseQuery({ ...accountQuery(accountId), select: accountOf }).data;
}

export function useReloadAccount(accountId: string) {
  const queryClient = useQueryClient();
  return async () =>
    accountOf(await queryClient.query({ ...accountQuery(accountId), staleTime: 0 }));
}

export function accountName(queryClient: QueryClient, accountId: string) {
  return queryClient.getQueryData(accountQuery(accountId).queryKey)?.name ?? "";
}

export class NotAnAccountId extends Error {}

export async function loadAccount(queryClient: QueryClient, accountId: string) {
  try {
    if (!schemas.GetAccountParams.safeParse({ accountId }).success) throw new NotAnAccountId();

    const query = accountQuery(accountId);
    const failed = queryClient.getQueryState(query.queryKey)?.status === "error";
    const account = await (failed
      ? queryClient.query(query)
      : queryClient.query({ ...query, staleTime: "static" }));

    rememberLastAccount(account.id);
  } catch (error) {
    if (isNoAccessToAccount(error)) forgetAccountsYouLeft(queryClient);
    throw error;
  }
}

function forgetAccountsYouLeft(queryClient: QueryClient) {
  forgetLastAccount();
  queryClient.removeQueries({ queryKey: getListMyAccountsQueryKey(), exact: true });
}

export function isNoAccessToAccount(error: unknown) {
  if (error instanceof NotAnAccountId) return true;
  if (!(error instanceof LumeApiError)) return false;
  return error.status === 403 || error.code === "account.account.not_found";
}
