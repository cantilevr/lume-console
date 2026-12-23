import { permissionOf, useSignOut as useSignOutMutation } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import i18next from "i18next";
import { toast } from "sonner";
import { useAction } from "@/platform/access/use-action";
import { isSignedOut } from "@/platform/api/session";
import { setSentryUser } from "@/platform/errors/sentry";

export function useSignOut() {
  const queryClient = useQueryClient();
  const action = useAction({
    permission: permissionOf.signOut,
    mutation: useSignOutMutation({ mutation: { meta: { endsSession: true } } }),
  });

  async function run() {
    try {
      await action.run(undefined);
    } catch (error) {
      if (!isSignedOut(error)) {
        toast.error(i18next.t("signOutFailed", { ns: "identity" }), { id: "sign-out-failed" });
        return false;
      }
    }

    queryClient.clear();
    setSentryUser(null);
    return true;
  }

  return { ...action, run };
}
