import {
  LumeApiError,
  permissionOf,
  schemas,
  useChangeWine as useChangeWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { reloadWineLists } from "./reload-wine-lists";
import { isWineGone, wineOf, wineQuery } from "./use-wine";
import { useWineLanguages } from "./use-wine-languages";
import { missingText } from "@/features/cellar/components/missing-text";
import type { WineChange } from "@/features/cellar/model/wine";
import { useAction } from "@/platform/access/use-action";
import { inTurn } from "@/platform/api/in-turn";
import type { Language } from "@/platform/i18n/language";

export const changeWineSchema = schemas.ChangeWineBody;

export const changeWineMaxima = {
  grapes: schemas.changeWineBodyGrapesMax,
  formats: schemas.changeWineBodyOffersMax,
};

export function useChangeWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { t, i18n } = useTranslation("cellar");
  const wine = wineQuery(accountId, wineId);
  const languages = useWineLanguages(accountId);
  const action = useAction({
    permission: permissionOf.changeWine,
    mutation: useChangeWineMutation(),
    onDone: async (changed) => {
      queryClient.setQueryData(wine.queryKey, changed);
      await reloadWineLists(queryClient, accountId);
      await router.invalidate();
    },
  });

  async function run(change: WineChange) {
    try {
      return wineOf(await action.run({ accountId, wineId, data: languages.sendable(change) }));
    } catch (error) {
      if (isWineGone(error)) await reloadGone();
      throw withMissingNamed(await languages.afterRefusal(error));
    }
  }

  async function reloadGone() {
    await reloadWineLists(queryClient, accountId);
    await queryClient.refetchQueries({ queryKey: wine.queryKey });
  }

  function withMissingNamed(error: unknown) {
    if (!(error instanceof LumeApiError) || error.code !== "cellar.wine.incomplete") return error;
    const missing = error.params.missing as string[];
    const fields = missingText(missing, t, i18n.resolvedLanguage as Language);
    return new LumeApiError({
      status: error.status,
      code: error.code,
      params: { ...error.params, fields },
      fields: error.fields,
      traceId: error.traceId,
      cause: error,
    });
  }

  return {
    ...action,
    run,
    inTurn: <Result>(work: () => Promise<Result>) => inTurn(queryClient, wine.queryKey, work),
  };
}
