import { permissionOf, useRemoveWine as useRemoveWineMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { reloadAfterRefusal } from "./reload-after-refusal";
import { reloadWineLists } from "./reload-wine-lists";
import { stopReloadingWine, wineQuery } from "./use-wine";
import { useAction } from "@/platform/access/use-action";

export function useRemoveWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const wine = wineQuery(accountId, wineId);
  const action = useAction({
    permission: permissionOf.removeWine,
    mutation: useRemoveWineMutation(),
    onDone: async () => {
      const wines = {
        to: "/accounts/$accountId/cellar/wines",
        params: { accountId },
        search: {},
      } as const;

      await stopReloadingWine(queryClient, accountId, wineId);
      await reloadWineLists(queryClient, accountId);
      await router.preloadRoute(wines);
      await router.navigate({ ...wines, ignoreBlocker: true });
      queryClient.removeQueries({ queryKey: wine.queryKey, exact: true });
    },
  });

  async function run(version: number) {
    try {
      await action.run({ accountId, wineId, params: { version } });
    } catch (error) {
      await reloadAfterRefusal(queryClient, accountId, wineId, error);
      throw error;
    }
  }

  return { ...action, run };
}
