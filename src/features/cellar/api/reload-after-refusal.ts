import { LumeApiError } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { reloadWineLists } from "./reload-wine-lists";
import { isWineGone, wineQuery } from "./use-wine";

export async function reloadAfterRefusal(
  queryClient: QueryClient,
  accountId: string,
  wineId: string,
  error: unknown,
) {
  if (isWineGone(error)) await reloadWineLists(queryClient, accountId);
  if (isWineGone(error) || isOutdated(error)) {
    await queryClient.refetchQueries({ queryKey: wineQuery(accountId, wineId).queryKey });
  }
}

function isOutdated(error: unknown) {
  return (
    error instanceof LumeApiError &&
    (error.code === "conflict.stale" || error.code === "cellar.wine.incomplete")
  );
}
