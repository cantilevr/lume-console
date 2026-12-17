import type { AccountResponse } from "@cantilevr/lume-api-client";
import { type QueryClient, useQuery } from "@tanstack/react-query";
import i18next from "i18next";
import { useTranslation } from "react-i18next";
import { wineOf, wineQuery } from "./use-wine";
import { wineTitle } from "@/features/cellar/components/wine-name";
import type { Wine } from "@/features/cellar/model/wine";
import { accountQuery } from "@/platform/access/account-query";
import type { Language } from "@/platform/i18n/language";

function titleOf(wine: Wine | undefined, account: AccountResponse | undefined, language: Language) {
  const title = wine && account && wineTitle(wine, account.languages, language);
  return title || i18next.t("wine", { ns: "cellar", lng: language });
}

export function wineTitleIn(queryClient: QueryClient, accountId: string, wineId: string) {
  const answer = queryClient.getQueryData(wineQuery(accountId, wineId).queryKey);
  const wine = answer && wineOf(answer);
  const account = queryClient.getQueryData(accountQuery(accountId).queryKey);
  return titleOf(wine, account, i18next.resolvedLanguage as Language);
}

export function useWineTitle(accountId: string, wineId: string) {
  const { i18n } = useTranslation("cellar");
  const { data: wine } = useQuery({
    ...wineQuery(accountId, wineId),
    select: wineOf,
    enabled: false,
  });
  const { data: account } = useQuery({ ...accountQuery(accountId), enabled: false });
  return titleOf(wine, account, i18n.resolvedLanguage as Language);
}
