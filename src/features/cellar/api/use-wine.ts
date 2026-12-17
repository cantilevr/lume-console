import {
  getGetWineQueryKey,
  getWine,
  LumeApiError,
  schemas,
  type WineResponse,
} from "@cantilevr/lume-api-client";
import {
  type QueryClient,
  queryOptions,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { notFound, useRouter } from "@tanstack/react-router";
import { reloadWineLists } from "./reload-wine-lists";
import type { Wine, WineStatus } from "@/features/cellar/model/wine";

const removed = new WeakSet<object>();
const unlessRemoved = (query: object) => !removed.has(query);

export function wineQuery(accountId: string, wineId: string) {
  return queryOptions({
    queryKey: getGetWineQueryKey(accountId, wineId),
    queryFn: ({ signal }) => getWine(accountId, wineId, { signal }),
    refetchOnWindowFocus: unlessRemoved,
    refetchOnReconnect: unlessRemoved,
  });
}

export function wineOf(wine: WineResponse): Wine {
  const { id, producer, name, region, grapes, vintage, alcohol, notes, offers } = wine;
  const { photoUrl, sheetUrl, status, missing, version } = wine;
  return {
    id,
    producer,
    name,
    region,
    grapes,
    vintage,
    alcohol,
    notes,
    offers: offers.map(({ id, label, price, units, volumeMl }) => ({
      id,
      label,
      price,
      units,
      volumeMl,
    })),
    photoUrl,
    sheetUrl,
    status: status as WineStatus,
    missing,
    version,
  };
}

export function stopReloadingWine(queryClient: QueryClient, accountId: string, wineId: string) {
  const { queryKey } = wineQuery(accountId, wineId);
  const query = queryClient.getQueryCache().find({ queryKey, exact: true });
  if (query) removed.add(query);
  return queryClient.cancelQueries({ queryKey, exact: true });
}

function isWineId(wineId: string) {
  return schemas.GetWineParams.shape.wineId.safeParse(wineId).success;
}

export async function loadWine(queryClient: QueryClient, accountId: string, wineId: string) {
  if (!isWineId(wineId)) throw notFound();
  const query = wineQuery(accountId, wineId);
  const failed = queryClient.getQueryState(query.queryKey)?.status === "error";
  await queryClient.query({ ...query, staleTime: failed ? 0 : "static" });
}

export function useWine(accountId: string, wineId: string): { wine: Wine; isGone: boolean } {
  const { data, error } = useSuspenseQuery({ ...wineQuery(accountId, wineId), select: wineOf });
  return { wine: data, isGone: isWineGone(error) };
}

export function useReloadWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  return async () => {
    try {
      const wine = await queryClient.query({ ...wineQuery(accountId, wineId), staleTime: 0 });
      await router.invalidate();
      return wineOf(wine);
    } catch (error) {
      if (isWineGone(error)) await reloadWineLists(queryClient, accountId);
      throw error;
    }
  };
}

export function isWineGone(error: unknown) {
  return error instanceof LumeApiError && error.code === "cellar.wine.not_found";
}
