import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName, DetailsPage, DetailsSkeleton } from "@/features/account";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/settings/details")({
  staticData: { place: { section: "settings", page: "details" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "account:accounts:view"),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("detailsTitle", { ns: "account" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: DetailsSkeleton,
  component: DetailsRoute,
});

function DetailsRoute() {
  const { accountId } = Route.useParams();
  return <DetailsPage accountId={accountId} />;
}
