import { useNavigate } from "@tanstack/react-router";
import { forgetLastAccount } from "@/features/account/storage/last-account";
import { useSignOut } from "@/features/identity";
import { confirmLeaving } from "@/platform/forms/leaving";

export function useSignOutAndLeave() {
  const signOut = useSignOut();
  const navigate = useNavigate();

  async function run() {
    if (!(await confirmLeaving())) return;
    if (!(await signOut.run())) return;

    forgetLastAccount();
    await navigate({ to: "/sign-in", ignoreBlocker: true });
  }

  return { run, pending: signOut.pending };
}
