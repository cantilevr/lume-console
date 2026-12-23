import { type AccountResponse, permissionOf } from "@cantilevr/lume-api-client";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountOf } from "./use-account";
import { myAccountsQuery } from "./use-my-accounts";
import type { ConnectableAccounts } from "@/features/account/model/connect";
import { lastAccount } from "@/features/account/storage/last-account";
import { isHeld } from "@/platform/access/held";

export function useConnectableAccounts() {
  return useSuspenseQuery({ ...myAccountsQuery(), select: connectableOf }).data;
}

function connectableOf(answer: AccountResponse[]): ConnectableAccounts {
  const accounts = answer
    .filter((account) => isHeld(permissionOf.allowAuthorization, account))
    .map(accountOf);

  const last = lastAccount();
  const startsOn = accounts.find((account) => account.id === last) ?? accounts[0];
  return { accounts, startsOn: startsOn?.id ?? null };
}
