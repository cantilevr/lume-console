import {
  permissionOf,
  schemas,
  useClaimAddress as useClaimAddressMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { accountOf } from "./use-account";
import type { AddressClaim } from "@/features/account/model/account";
import { accountQuery } from "@/platform/access/account-query";
import { useAction } from "@/platform/access/use-action";

export const claimAddressSchema = schemas.ClaimAddressBody;

export function useClaimAddress(accountId: string) {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.claimAddress,
    mutation: useClaimAddressMutation(),
    onDone: (account) => {
      queryClient.setQueryData(accountQuery(accountId).queryKey, account);
    },
  });

  async function run(claim: AddressClaim) {
    return accountOf(await action.run({ accountId, data: claim }));
  }

  return { ...action, run };
}
