import { type AgentResponse, getListAgentsQueryKey, listAgents } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import type { Agent } from "@/features/identity/model/agent";

function agentsQuery(accountId: string) {
  return queryOptions({
    queryKey: getListAgentsQueryKey(accountId),
    queryFn: ({ signal }) => listAgents(accountId, { signal }),
    select: (agents) => agents.map(agentOf),
  });
}

function agentOf(agent: AgentResponse): Agent {
  const { id, clientName, redirectHost, personName, connectedAt, lastUsedAt } = agent;
  return { id, clientName, redirectHost, personName, connectedAt, lastUsedAt };
}

export async function loadAgents(queryClient: QueryClient, accountId: string) {
  await queryClient.query(agentsQuery(accountId));
}

export function useAgents(accountId: string) {
  return useSuspenseQuery(agentsQuery(accountId)).data;
}
