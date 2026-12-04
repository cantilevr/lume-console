import { type AccountResponse, LumeApiError, schemas } from "@cantilevr/lume-api-client";
import { type QueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { rememberLastAccount } from "@/features/account/storage/last-account";
import { accountQuery } from "@/platform/access/account-query";

export type Account = AccountResponse;

export class NotAnAccountId extends Error {}

export async function loadAccount(queryClient: QueryClient, accountId: string) {
  if (!schemas.GetAccountParams.safeParse({ accountId }).success) throw new NotAnAccountId();
  const account = await queryClient.ensureQueryData(accountQuery(accountId));
  rememberLastAccount(account.id);
  return account;
}

export function isNoAccessToAccount(error: unknown) {
  if (error instanceof NotAnAccountId) return true;
  if (!(error instanceof LumeApiError)) return false;
  return error.status === 403 || error.code === "account.account.not_found";
}

export function useAccount() {
  const { accountId } = useParams({ strict: false });
  if (!accountId) throw new Error("useAccount is used outside an account's route");
  return useSuspenseQuery(accountQuery(accountId)).data;
}
