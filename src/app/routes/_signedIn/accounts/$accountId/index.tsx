import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { modules } from "@/app/modules";
import { accountName, HomePage, HomeSkeleton, loadHome } from "@/features/account";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/")({
  staticData: { place: { page: "home" } },
  loader: ({ context, params }) => loadHome(context.queryClient, params.accountId, modules),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("home", { ns: "account" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  pendingComponent: HomeRouteSkeleton,
  component: HomeRoute,
});

function HomeRoute() {
  const { accountId } = Route.useParams();
  return <HomePage accountId={accountId} modules={modules} />;
}

function HomeRouteSkeleton() {
  return <HomeSkeleton modules={modules} />;
}
