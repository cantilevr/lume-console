import {
  LumeApiError,
  permissionOf,
  useRemoveWine as useRemoveWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { reloadWineLists } from "./reload-wine-lists";
import { isWineGone, wineQuery } from "./use-wine";
import { useAction } from "@/platform/access/use-action";

export function useRemoveWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const wine = wineQuery(accountId, wineId);
  const action = useAction({
    permission: permissionOf.removeWine,
    mutation: useRemoveWineMutation(),
    onDone: async () => {
      await reloadWineLists(queryClient, accountId);
      await router.navigate({
        to: "/accounts/$accountId/cellar/wines",
        params: { accountId },
        search: {},
        ignoreBlocker: true,
      });
      queryClient.removeQueries({ queryKey: wine.queryKey, exact: true });
    },
  });

  async function run(version: number) {
    try {
      await action.run({ accountId, wineId, params: { version } });
    } catch (error) {
      if (isWineGone(error)) await reloadWineLists(queryClient, accountId);
      if (isWineGone(error) || isStale(error)) {
        await queryClient.refetchQueries({ queryKey: wine.queryKey });
      }
      throw error;
    }
  }

  return { ...action, run };
}

function isStale(error: unknown) {
  return error instanceof LumeApiError && error.code === "conflict.stale";
}
