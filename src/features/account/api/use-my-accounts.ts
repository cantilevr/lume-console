import {
  type AccountResponse,
  getListMyAccountsQueryKey,
  listMyAccounts,
} from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { accountOf } from "./use-account";
import { lastAccount } from "@/features/account/storage/last-account";

const PAGE_SIZE = 200;

export function myAccountsQuery() {
  return queryOptions({
    queryKey: getListMyAccountsQueryKey(),
    queryFn: ({ signal }) => everyAccountOf(signal),
    select: accountsOf,
  });
}

function accountsOf(accounts: AccountResponse[]) {
  return accounts.map(accountOf);
}

async function everyAccountOf(signal: AbortSignal) {
  const accounts: AccountResponse[] = [];
  let after: string | undefined;

  do {
    const page = await listMyAccounts({ limit: PAGE_SIZE, after }, { signal });
    accounts.push(...page.items);
    after = page.next ?? undefined;
  } while (after);

  return accounts;
}

export function loadMyAccounts(queryClient: QueryClient) {
  return queryClient.query({ ...myAccountsQuery(), staleTime: "static" });
}

export function useMyAccounts() {
  return useSuspenseQuery(myAccountsQuery()).data;
}

export type StartingPoint = { home: string } | "choose" | "none";

export async function startingPoint(
  queryClient: QueryClient,
  { usesLast }: { usesLast: boolean },
): Promise<StartingPoint> {
  const accounts = await queryClient.query({ ...myAccountsQuery(), staleTime: "static" });
  const [only] = accounts;
  if (!only) return "none";
  if (accounts.length === 1) return { home: only.id };
  if (!usesLast) return "choose";

  const last = lastAccount();
  return accounts.some((account) => account.id === last) && last ? { home: last } : "choose";
}
