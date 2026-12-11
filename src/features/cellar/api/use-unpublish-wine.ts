import {
  permissionOf,
  useUnpublishWine as useUnpublishWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { reloadAfterRefusal } from "./reload-after-refusal";
import { reloadWineLists } from "./reload-wine-lists";
import { wineQuery } from "./use-wine";
import { useAction } from "@/platform/access/use-action";

export function useUnpublishWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const wine = wineQuery(accountId, wineId);
  const action = useAction({
    permission: permissionOf.unpublishWine,
    mutation: useUnpublishWineMutation(),
    onDone: async (unpublished) => {
      queryClient.setQueryData(wine.queryKey, unpublished);
      await reloadWineLists(queryClient, accountId);
    },
  });

  async function run() {
    const { version } = await queryClient.ensureQueryData(wine);
    try {
      return await action.run({ accountId, wineId, params: { version } });
    } catch (error) {
      await reloadAfterRefusal(queryClient, accountId, wineId, error);
      throw error;
    }
  }

  return { ...action, run };
}
