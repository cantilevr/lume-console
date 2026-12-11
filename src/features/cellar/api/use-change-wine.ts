import {
  type ChangeWineRequest,
  getListWinesQueryKey,
  LumeApiError,
  permissionOf,
  schemas,
  useChangeWine as useChangeWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { isWineGone, wineQuery } from "./use-wine";
import { missingText } from "@/features/cellar/components/missing-text";
import { useAction } from "@/platform/access/use-action";
import type { Language } from "@/platform/i18n/language";

export type WineChange = ChangeWineRequest;

export const changeWineSchema = schemas.ChangeWineBody;

export function useChangeWine(accountId: string, wineId: string) {
  const queryClient = useQueryClient();
  const { t, i18n } = useTranslation("cellar");
  const action = useAction({
    permission: permissionOf.changeWine,
    mutation: useChangeWineMutation(),
    onDone: async (wine) => {
      queryClient.setQueryData(wineQuery(accountId, wineId).queryKey, wine);
      await invalidateLists();
    },
  });

  function invalidateLists() {
    return queryClient.invalidateQueries({
      queryKey: getListWinesQueryKey(accountId),
      refetchType: "all",
    });
  }

  async function run(change: WineChange) {
    try {
      return await action.run({ accountId, wineId, data: change });
    } catch (error) {
      if (isWineGone(error)) await invalidateLists();
      throw withMissingNamed(error);
    }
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

  return { ...action, run };
}
