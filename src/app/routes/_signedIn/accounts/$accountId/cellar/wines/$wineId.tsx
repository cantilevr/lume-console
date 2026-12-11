import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { accountName } from "@/features/account";
import {
  isWineGone,
  loadWine,
  WineGonePage,
  WinePage,
  WineSkeleton,
  wineTitleIn,
} from "@/features/cellar";
import { needs } from "@/platform/access/needs";
import { PageError } from "@/platform/errors/page-error";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/$wineId")({
  staticData: { place: { section: "cellar", parent: "wines", page: "wine" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "cellar:wines:view"),
  loader: ({ context, params }) => loadWine(context.queryClient, params.accountId, params.wineId),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${wineTitleIn(match.context.queryClient, params.accountId, params.wineId)} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: WineSkeleton,
  errorComponent: WineFailure,
  component: WineRoute,
});

function WineRoute() {
  const { accountId, wineId } = Route.useParams();
  return <WinePage accountId={accountId} wineId={wineId} />;
}

function WineFailure(props: ErrorComponentProps) {
  const { accountId } = Route.useParams();
  if (isWineGone(props.error)) return <WineGonePage accountId={accountId} />;
  return <PageError {...props} />;
}
