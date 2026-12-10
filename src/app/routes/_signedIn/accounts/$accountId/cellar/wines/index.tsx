import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import {
  loadWines,
  WinesPage,
  WinesSkeleton,
  type WineStatus,
  wineStatusOf,
} from "@/features/cellar";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/")({
  staticData: { place: { section: "cellar", page: "wines" } },
  validateSearch: (search): { status?: WineStatus } => ({
    status: wineStatusOf(search.status),
  }),
  loaderDeps: ({ search }) => ({ status: search.status }),
  loader: ({ context, params, deps }) =>
    loadWines(context.queryClient, params.accountId, deps.status),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("wines", { ns: "cellar" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: WinesSkeleton,
  component: WinesRoute,
});

function WinesRoute() {
  const { accountId } = Route.useParams();
  const { status } = Route.useSearch();
  return <WinesPage accountId={accountId} status={status} />;
}
