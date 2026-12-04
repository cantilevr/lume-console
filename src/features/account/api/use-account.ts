import {
  type AccountResponse,
  getListMyAccountsQueryKey,
  LumeApiError,
  schemas,
} from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { forgetLastAccount, rememberLastAccount } from "@/features/account/storage/last-account";
import { accountQuery } from "@/platform/access/account-query";

export type Account = AccountResponse;

export class NotAnAccountId extends Error {}

export async function loadAccount(queryClient: QueryClient, accountId: string) {
  try {
    if (!schemas.GetAccountParams.safeParse({ accountId }).success) throw new NotAnAccountId();
    const account = await queryClient.ensureQueryData(accountQuery(accountId));
    rememberLastAccount(account.id);
    return account;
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
