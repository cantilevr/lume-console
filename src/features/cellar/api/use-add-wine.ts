import {
  type AddWineRequest,
  getListWinesQueryKey,
  permissionOf,
  schemas,
  useAddWine as useAddWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { wineQuery } from "./use-wine";
import { useWineLanguages } from "./use-wine-languages";
import { useAction } from "@/platform/access/use-action";

export type NewWine = AddWineRequest;

export const addWineSchema = schemas.AddWineBody;

export const addWineMaxima = {
  grapes: schemas.addWineBodyGrapesMax,
  formats: schemas.addWineBodyOffersMax,
};

export function useAddWine(accountId: string) {
  const queryClient = useQueryClient();
  const languages = useWineLanguages(accountId);
  const action = useAction({
    permission: permissionOf.addWine,
    mutation: useAddWineMutation(),
    onDone: (added) => {
      queryClient.setQueryData(wineQuery(accountId, added.id).queryKey, added);
      return queryClient.invalidateQueries({ queryKey: getListWinesQueryKey(accountId) });
    },
  });

  async function run(wine: NewWine) {
    try {
      return await action.run({ accountId, data: languages.sendable(wine) });
    } catch (error) {
      throw await languages.afterRefusal(error);
    }
  }

  return { ...action, run };
}
