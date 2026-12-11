import { permissionOf, useChangeSheet as useChangeSheetMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { reloadAfterRefusal } from "./reload-after-refusal";
import { reloadWineLists } from "./reload-wine-lists";
import { wineQuery } from "./use-wine";
import type { Wine } from "./use-wines";
import { useAction } from "@/platform/access/use-action";
import { inTurn } from "@/platform/api/in-turn";

type OnChanged = (sent: number, wine: Wine) => void;

export function useChangeSheet(accountId: string, wineId: string, onChanged?: OnChanged) {
  const queryClient = useQueryClient();
  const wine = wineQuery(accountId, wineId);
  const action = useAction({
    permission: permissionOf.changeSheet,
    mutation: useChangeSheetMutation(),
    onDone: async (changed) => {
      queryClient.setQueryData(wine.queryKey, changed);
      await reloadWineLists(queryClient, accountId);
    },
  });

  function run(key: string) {
    return inTurn(queryClient, wine.queryKey, async () => {
      const { version } = await queryClient.query({ ...wine, staleTime: "static" });
      try {
        const changed = await action.run({ accountId, wineId, data: { key, version } });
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
