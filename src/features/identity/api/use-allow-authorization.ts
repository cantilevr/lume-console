import {
  permissionOf,
  useAllowAuthorization as useAllowAuthorizationMutation,
} from "@cantilevr/lume-api-client";
import { useAction } from "@/platform/access/use-action";

export function useAllowAuthorization(authorizationId: string) {
  const action = useAction({
    permission: permissionOf.allowAuthorization,
    mutation: useAllowAuthorizationMutation({
      mutation: { meta: { signInHref: `/sign-in?authorization=${authorizationId}` } },
    }),
    onDone: ({ redirectTo }) => window.location.assign(redirectTo),
  });

  async function run(accountId: string) {
    await action.run({ accountId, data: { authorization: authorizationId } });
  }

  return { ...action, run };
}
