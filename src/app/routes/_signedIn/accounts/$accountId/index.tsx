import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName, HomePage, HomeSkeleton } from "@/features/account";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/")({
  staticData: { place: { page: "home" } },
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("home", { ns: "account" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: HomeSkeleton,
  component: HomeRoute,
});

function HomeRoute() {
  const { accountId } = Route.useParams();
  return <HomePage accountId={accountId} />;
}
