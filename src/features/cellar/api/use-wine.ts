import { getGetWineQueryKey, getWine, LumeApiError, schemas } from "@cantilevr/lume-api-client";
import {
  type QueryClient,
  queryOptions,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import i18next from "i18next";
import { useTranslation } from "react-i18next";
import type { Wine } from "./use-wines";
import { wineTitle } from "@/features/cellar/components/wine-name";
import { accountQuery } from "@/platform/access/account-query";
import type { Language } from "@/platform/i18n/language";

export function wineQuery(accountId: string, wineId: string) {
  return queryOptions({
    queryKey: getGetWineQueryKey(accountId, wineId),
    queryFn: ({ signal }) => getWine(accountId, wineId, { signal }),
  });
}

export function isWineId(wineId: string) {
  return schemas.GetWineParams.shape.wineId.safeParse(wineId).success;
}

export async function loadWine(queryClient: QueryClient, accountId: string, wineId: string) {
  if (!isWineId(wineId)) throw notFound();
  await queryClient.query({ ...wineQuery(accountId, wineId), staleTime: "static" });
}

export function useWine(accountId: string, wineId: string): Wine {
  return useSuspenseQuery(wineQuery(accountId, wineId)).data;
}

export function useReloadWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.query({ ...wineQuery(accountId, wineId), staleTime: 0 });
}

export function wineTitleIn(queryClient: QueryClient, accountId: string, wineId: string) {
  const wine = queryClient.getQueryData(wineQuery(accountId, wineId).queryKey);
  const account = queryClient.getQueryData(accountQuery(accountId).queryKey);
  const language = i18next.resolvedLanguage as Language;
  const title = wine && account && wineTitle(wine, account.languages, language);
  return title || i18next.t("wine", { ns: "cellar" });
}

export function useWineTitle(accountId: string, wineId: string) {
  const { t, i18n } = useTranslation("cellar");
  const { data: wine } = useQuery({ ...wineQuery(accountId, wineId), enabled: false });
  const { data: account } = useQuery({ ...accountQuery(accountId), enabled: false });
  const language = i18n.resolvedLanguage as Language;
  const title = wine && account && wineTitle(wine, account.languages, language);
  return title || t("wine");
}

export function isWineGone(error: unknown) {
  return error instanceof LumeApiError && error.code === "cellar.wine.not_found";
}
