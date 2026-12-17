import {
  getListMyAccountsQueryKey,
  permissionOf,
  useChangeLogo as useChangeLogoMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { accountOf } from "./use-account";
import type { LogoChange } from "@/features/account/model/logo";
import { accountQuery } from "@/platform/access/account-query";
import { useAction } from "@/platform/access/use-action";

export function useChangeLogo(accountId: string) {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.changeLogo,
    mutation: useChangeLogoMutation(),
    onDone: async (account) => {
      queryClient.setQueryData(accountQuery(accountId).queryKey, account);
      await queryClient.invalidateQueries({ queryKey: getListMyAccountsQueryKey() });
    },
  });

  async function run(change: LogoChange) {
    return accountOf(await action.run({ accountId, data: change }));
  }

  return { ...action, run };
}
