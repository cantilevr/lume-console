import {
  type ChangeLanguagesRequest,
  permissionOf,
  schemas,
  useChangeLanguages as useChangeLanguagesMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { accountQuery } from "@/platform/access/account-query";
import { useAction } from "@/platform/access/use-action";

export type LanguagesChange = ChangeLanguagesRequest;

export const changeLanguagesSchema = schemas.ChangeLanguagesBody;

export function useChangeLanguages(accountId: string) {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.changeLanguages,
    mutation: useChangeLanguagesMutation(),
    onDone: (account) => {
      queryClient.setQueryData(accountQuery(accountId).queryKey, account);
    },
  });

  function run(change: LanguagesChange) {
    return action.run({ accountId, data: change });
  }

  return { ...action, run };
}
