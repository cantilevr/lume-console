import {
  type AgentResponse,
  getListAgentsQueryKey,
  permissionOf,
  useDisconnectAgent as useDisconnectAgentMutation,
} from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/platform/access/use-action";

export function useDisconnectAgent(accountId: string) {
  const queryClient = useQueryClient();
  const agents = getListAgentsQueryKey(accountId);
  const action = useAction({
    permission: permissionOf.disconnectAgent,
    mutation: useDisconnectAgentMutation(),
    onDone: (_, { connectionId }) => {
      queryClient.setQueryData<AgentResponse[]>(agents, (listed) =>
        listed?.filter((agent) => agent.id !== connectionId),
      );
      void queryClient.invalidateQueries({ queryKey: agents });
    },
  });

  async function run(connectionId: string) {
    await action.run({ accountId, connectionId });
  }

  return { ...action, run };
}
