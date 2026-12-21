import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName, useAccount } from "@/features/account";
import { AgentsPage, AgentsSkeleton, loadAgents } from "@/features/identity";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/settings/agents")({
  staticData: { place: { section: "settings", page: "agents" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "identity:agents:list"),
  loader: ({ context, params }) => loadAgents(context.queryClient, params.accountId),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("agents", { ns: "identity" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: AgentsSkeleton,
  component: AgentsRoute,
});

function AgentsRoute() {
  const { accountId } = Route.useParams();
  const account = useAccount(accountId);
  return <AgentsPage accountId={accountId} accountName={account.name} />;
}
