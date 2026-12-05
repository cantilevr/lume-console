import {
  type ChangeAccountDetailsRequest,
  getListMyAccountsQueryKey,
  permissionOf,
  schemas,
  useChangeAccountDetails as useChangeAccountDetailsMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { accountQuery } from "@/platform/access/account-query";
import { useAction } from "@/platform/access/use-action";

export type AccountDetailsChange = ChangeAccountDetailsRequest;

export const changeAccountDetailsSchema = schemas.ChangeAccountDetailsBody;

export function useChangeAccountDetails(accountId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const action = useAction({
    permission: permissionOf.changeAccountDetails,
    mutation: useChangeAccountDetailsMutation(),
    onDone: async (account) => {
      queryClient.setQueryData(accountQuery(accountId).queryKey, account);
      await queryClient.invalidateQueries({ queryKey: getListMyAccountsQueryKey() });
      await router.invalidate();
    },
  });

  function run(change: AccountDetailsChange) {
    return action.run({ accountId, data: change });
  }

  return { ...action, run };
}
