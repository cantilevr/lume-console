import {
  permissionOf,
  useUnpublishWine as useUnpublishWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { reloadAfterRefusal } from "./reload-after-refusal";
import { reloadWineLists } from "./reload-wine-lists";
import { wineOf, wineQuery } from "./use-wine";
import type { Wine } from "@/features/cellar/model/wine";
import { useAction } from "@/platform/access/use-action";
import { inTurn } from "@/platform/api/in-turn";

type OnChanged = (sent: number, wine: Wine) => void;

export function useUnpublishWine(accountId: string, wineId: string, onChanged?: OnChanged) {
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

  function run() {
    return inTurn(queryClient, wine.queryKey, async () => {
      const { version } = await queryClient.query({ ...wine, staleTime: "static" });
      try {
        const changed = wineOf(await action.run({ accountId, wineId, params: { version } }));
        onChanged?.(version, changed);
        return changed;
      } catch (error) {
        await reloadAfterRefusal(queryClient, accountId, wineId, error);
        throw error;
      }
    });
  }

  return { ...action, run };
}
