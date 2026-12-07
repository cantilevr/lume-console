import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignOutAndLeave } from "@/features/account/api/use-sign-out-and-leave";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";

type Props = {
  variant: "ghost" | "outline";
};

export function SignOutButton({ variant }: Props) {
  const { t } = useTranslation("account");
  const signOut = useSignOutAndLeave();
  const showsSpinner = useDelayedPending(signOut.pending);

  return (
    <Button
      variant={variant}
      isPending={signOut.pending}
      showsSpinner={showsSpinner}
      onClick={() => void signOut.run()}
    >
      {!showsSpinner && <LogOut data-icon="inline-start" />}
      {t("signOut")}
    </Button>
  );
}
