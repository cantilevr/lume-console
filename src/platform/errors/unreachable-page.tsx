import { useRouter } from "@tanstack/react-router";
import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { Button } from "@/ui/button";
import { PageMessage } from "@/ui/page-message";

export function UnreachablePage() {
  const { t } = useTranslation("platform");
  const router = useRouter();

  return (
    <PageMessage
      fillsScreen
      icon={<WifiOff />}
      title={t("unreachableTitle")}
      description={t("checkConnection")}
      action={<Button onClick={() => router.invalidate()}>{t("tryAgain")}</Button>}
    />
  );
}

type FailureProps = {
  error: unknown;
};

export function UnreachableFailure({ error }: FailureProps) {
  if (isSignedOut(error)) return null;
  if (isUnreachable(error)) return <UnreachablePage />;
  throw error;
}
