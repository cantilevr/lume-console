import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import {
  filterTextOf,
  loadWines,
  type WineFilterValues,
  WinesPage,
  WinesSkeleton,
  wineStatusOf,
} from "@/features/cellar";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/")({
  staticData: { place: { section: "cellar", page: "wines" } },
  validateSearch: (search): WineFilterValues => ({
    status: wineStatusOf(search.status),
    producer: filterTextOf(search.producer),
    region: filterTextOf(search.region),
    grape: filterTextOf(search.grape),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) => loadWines(context.queryClient, params.accountId, deps),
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
