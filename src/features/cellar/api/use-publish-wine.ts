import { permissionOf, usePublishWine as usePublishWineMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { reloadAfterRefusal } from "./reload-after-refusal";
import { reloadWineLists } from "./reload-wine-lists";
import { wineQuery } from "./use-wine";
import { useAction } from "@/platform/access/use-action";

export function usePublishWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const wine = wineQuery(accountId, wineId);
  const action = useAction({
    permission: permissionOf.publishWine,
    mutation: usePublishWineMutation(),
    onDone: async (published) => {
      queryClient.setQueryData(wine.queryKey, published);
      await reloadWineLists(queryClient, accountId);
    },
  });

  async function run() {
    const { version } = await queryClient.ensureQueryData(wine);
    try {
      return await action.run({ accountId, wineId, data: { version } });
    } catch (error) {
      await reloadAfterRefusal(queryClient, accountId, wineId, error);
      throw error;
    }
  }

  return { ...action, run };
}
