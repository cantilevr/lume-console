import {
  getListMyAccountsQueryKey,
  permissionOf,
  useRemoveLogo as useRemoveLogoMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { accountOf } from "./use-account";
import { accountQuery } from "@/platform/access/account-query";
import { useAction } from "@/platform/access/use-action";

export function useRemoveLogo(accountId: string) {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.removeLogo,
    mutation: useRemoveLogoMutation(),
    onDone: async (account) => {
      queryClient.setQueryData(accountQuery(accountId).queryKey, account);
      await queryClient.invalidateQueries({ queryKey: getListMyAccountsQueryKey() });
    },
  });

  async function run(version: number) {
    return accountOf(await action.run({ accountId, params: { version } }));
  }

  return { ...action, run };
}
