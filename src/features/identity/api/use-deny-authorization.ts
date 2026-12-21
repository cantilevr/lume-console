import {
  permissionOf,
  useDenyAuthorization as useDenyAuthorizationMutation,
} from "@cantilevr/lume-api-client";
import { signInHrefFor } from "./use-authorization";
import { useAction } from "@/platform/access/use-action";

export function useDenyAuthorization(authorizationId: string) {
  const action = useAction({
    permission: permissionOf.denyAuthorization,
    mutation: useDenyAuthorizationMutation({
      mutation: { meta: { signInHref: signInHrefFor(authorizationId) } },
    }),
    onDone: ({ redirectTo }) => window.location.assign(redirectTo),
  });

  async function run() {
    await action.run({ id: authorizationId });
  }

  return { ...action, run };
}
