import { useRouter } from "@tanstack/react-router";
import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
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
