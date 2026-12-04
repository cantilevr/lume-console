import { permissionOf, useSignOut as useSignOutMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/platform/access/use-action";
import { setSentryUser } from "@/platform/errors/sentry";

export function useSignOut() {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.signOut,
    mutation: useSignOutMutation({ mutation: { meta: { endsSession: true } } }),
  });

  async function run() {
    await Promise.allSettled([action.run(undefined)]);
    queryClient.clear();
    setSentryUser(null);
  }

  return { ...action, run };
}
