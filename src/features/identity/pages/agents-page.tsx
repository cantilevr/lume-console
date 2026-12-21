import { useTranslation } from "react-i18next";
import { useAgents } from "@/features/identity/api/use-agents";
import { AgentTable } from "@/features/identity/components/agent-table";
import { NoAgents } from "@/features/identity/components/no-agents";
import { DataTableSkeleton } from "@/ui/data-table";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";

type Props = {
  accountId: string;
};

export function AgentsPage({ accountId }: Props) {
  const { t } = useTranslation("identity");
  const agents = useAgents(accountId);

  return (
    <Page>
      <PageHeader title={t("agents")} description={t("agentsHint")} />
      {agents.length > 0 ? <AgentTable agents={agents} /> : <NoAgents />}
    </Page>
  );
}

export function AgentsSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton line="text" />
      <DataTableSkeleton columns={5} rows={3} />
    </Page>
  );
}
