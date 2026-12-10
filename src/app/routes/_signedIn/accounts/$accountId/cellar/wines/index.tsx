import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import { loadWines, WinesPage, WinesSkeleton } from "@/features/cellar";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/")({
  staticData: { place: { section: "cellar", page: "wines" } },
  loader: ({ context, params }) => loadWines(context.queryClient, params.accountId),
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
  return <WinesPage accountId={accountId} />;
}
