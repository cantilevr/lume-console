import { Bot } from "lucide-react";
import { useTranslation } from "react-i18next";
import { mcpAddressOf } from "@/features/identity/model/connected-agent";
import { CopyableField } from "@/ui/copyable-field";
import { PageMessage } from "@/ui/page-message";

export function NoAgents() {
  const { t } = useTranslation("identity");
  return (
    <PageMessage
      icon={<Bot />}
      title={t("noAgentsTitle")}
      description={t("noAgentsBody")}
      action={
        <CopyableField
          label={t("mcpAddress")}
          value={mcpAddressOf(import.meta.env.VITE_API_URL, window.location.origin)}
          copyLabel={t("copy")}
          copiedLabel={t("copied")}
        />
      }
    />
  );
}
