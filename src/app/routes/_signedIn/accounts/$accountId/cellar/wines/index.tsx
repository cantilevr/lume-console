import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import {
  loadWines,
  wineFiltersOf,
  type WineFilterValues,
  WinesPage,
  WinesSkeleton,
} from "@/features/cellar";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/")({
  staticData: { place: { section: "cellar", page: "wines" } },
  validateSearch: (search): WineFilterValues => wineFiltersOf(search),
  shouldReload: ({ cause }) => cause === "enter",
  loader: {
    handler: ({ context, params, location }) =>
      loadWines(context.queryClient, params.accountId, wineFiltersOf(location.search)),
    staleReloadMode: "blocking",
  },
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
  const filters = Route.useSearch();
  return <WinesPage accountId={accountId} filters={filters} />;
}
