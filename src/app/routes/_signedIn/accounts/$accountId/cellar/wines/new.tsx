import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import { AddWinePage } from "@/features/cellar";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/wines/new")({
  staticData: { place: { section: "cellar", parent: "wines", page: "addWine" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "cellar:wines:add"),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("addWine", { ns: "cellar" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  component: AddWineRoute,
});

function AddWineRoute() {
  const { accountId } = Route.useParams();
  return <AddWinePage accountId={accountId} />;
}
