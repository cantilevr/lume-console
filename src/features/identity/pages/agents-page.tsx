import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAgents } from "@/features/identity/api/use-agents";
import { useDisconnectAgent } from "@/features/identity/api/use-disconnect-agent";
import { AgentTable } from "@/features/identity/components/agent-table";
import { NoAgents } from "@/features/identity/components/no-agents";
import type { ConnectedAgent } from "@/features/identity/model/connected-agent";
import { useAccess } from "@/platform/access/use-access";
import { isAccessChanged } from "@/platform/api/access-changed";
import { isApiFailure } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { DataTableSkeleton } from "@/ui/data-table";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";

type Asked = { agent: ConnectedAgent; neighbour?: string };

type Props = {
  accountId: string;
  accountName: string;
};

export function AgentsPage({ accountId, accountName }: Props) {
  const { t } = useTranslation("identity");
  const { can } = useAccess();
  const agents = useAgents(accountId);
  const disconnection = useDisconnectAgent(accountId);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const showsDisconnecting = useDelayedPending(isDisconnecting);
  const title = useRef<HTMLHeadingElement>(null);
  const disconnectButtons = useRef(new Map<string, HTMLButtonElement>());
  const focusAfter = useRef<(() => void) | null>(null);

  async function disconnect({ agent, neighbour }: Asked) {
    setIsDisconnecting(true);
    try {
      await disconnection.run(agent.id);
      focusAfter.current = () => {
        const next = neighbour ? disconnectButtons.current.get(neighbour) : undefined;
        (next ?? title.current)?.focus();
      };
      toast(t("agentDisconnected"));
    } catch (error) {
      toastFailure(error, t("disconnectFailed"));
    } finally {
      setIsDisconnecting(false);
      setIsAsking(false);
    }
  }

  async function focusOnClose() {
    focusAfter.current?.();
    focusAfter.current = null;
  }

  return (
    <Page>
      <PageHeader title={t("agents")} titleRef={title} description={t("agentsHint")} />
      {agents.length > 0 ? (
        <AgentTable
          agents={agents}
          {...(can("identity:agents:disconnect") && {
            disconnect: {
              onClick: (agent) => {
                setAsked({ agent, neighbour: neighbourOf(agents, agent)?.id });
                setIsAsking(true);
              },
              buttonRef: (agentId, button) => {
                if (button) disconnectButtons.current.set(agentId, button);
                else disconnectButtons.current.delete(agentId);
              },
            },
          })}
        />
      ) : (
        <NoAgents />
      )}
      <ConfirmDialog
        isOpen={isAsking}
        title={t("disconnectTitle", { agent: asked?.agent.clientName })}
        description={t("disconnectBody", { account: accountName })}
        confirm={t("disconnect")}
        cancel={t("cancel")}
        onConfirm={() => asked && void disconnect(asked)}
        onCancel={() => setIsAsking(false)}
        isPending={isDisconnecting}
        showsSpinner={showsDisconnecting}
        focusOnClose={focusOnClose}
      />
    </Page>
  );
}

function neighbourOf(agents: ConnectedAgent[], agent: ConnectedAgent) {
  const index = agents.findIndex(({ id }) => id === agent.id);
  return agents[index + 1] ?? agents[index - 1];
}

function toastFailure(error: unknown, failed: string) {
  if (!isApiFailure(error)) throw error;
  if (isAccessChanged(error)) return;

  const reference = referenceOf(error);
  toast(failed, { description: reference && <Reference traceId={reference} align="start" /> });
}

export function AgentsSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton line="text" />
      <DataTableSkeleton columns={5} rows={3} />
    </Page>
  );
}
