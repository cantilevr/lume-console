import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { modules } from "@/app/modules";
import { accountName, SharedLinkPage } from "@/features/account";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/settings/shared-link")({
  staticData: { place: { section: "settings", page: "sharedLink" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "account:accounts:view"),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("sharedLink", { ns: "account" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  component: SharedLinkRoute,
});

function SharedLinkRoute() {
  const { accountId } = Route.useParams();
  return <SharedLinkPage accountId={accountId} modules={modules} />;
}
