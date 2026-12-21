import { useTranslation } from "react-i18next";
import type { Agent } from "@/features/identity/model/agent";
import { formattedDate, formattedDateTime } from "@/platform/i18n/formats";
import type { Language } from "@/platform/i18n/language";
import { type Column, DataTable } from "@/ui/data-table";

type Props = {
  agents: Agent[];
};

export function AgentTable({ agents }: Props) {
  const { t, i18n } = useTranslation("identity");
  const language = i18n.resolvedLanguage as Language;
  const columns: Column<Agent>[] = [
    { key: "name", header: t("agentName"), cell: (agent) => agent.clientName },
    { key: "returnsTo", header: t("agentReturnsTo"), cell: (agent) => agent.redirectHost },
    { key: "connectedBy", header: t("agentConnectedBy"), cell: (agent) => agent.personName },
    {
      key: "connectedAt",
      header: t("agentConnectedAt"),
      cell: (agent) => formattedDate(agent.connectedAt, language),
    },
    {
      key: "lastUsed",
      header: t("agentLastUsed"),
      cell: (agent) => formattedDateTime(agent.lastUsedAt, language),
    },
  ];

  return <DataTable columns={columns} rows={agents} rowKey={(agent) => agent.id} />;
}
