import {
  type AddWineRequest,
  getListWinesQueryKey,
  permissionOf,
  schemas,
  useAddWine as useAddWineMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/platform/access/use-action";

export type NewWine = AddWineRequest;

export const addWineSchema = schemas.AddWineBody;

export const addWineMaxima = {
  grapes: schemas.addWineBodyGrapesMax,
  formats: schemas.addWineBodyOffersMax,
};

export function useAddWine(accountId: string) {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.addWine,
    mutation: useAddWineMutation(),
    onDone: () =>
      queryClient.invalidateQueries({
        queryKey: getListWinesQueryKey(accountId),
        refetchType: "all",
      }),
  });

  function run(wine: NewWine) {
    return action.run({ accountId, data: wine });
  }

  return { ...action, run };
}
