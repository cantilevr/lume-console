import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { modules } from "@/app/modules";
import { accountName, LanguagesPage } from "@/features/account";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/settings/languages")({
  staticData: { place: { section: "settings", page: "languages" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "account:accounts:view"),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("languages", { ns: "account" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
  component: LanguagesRoute,
});

function LanguagesRoute() {
  const { accountId } = Route.useParams();
  return <LanguagesPage accountId={accountId} modules={modules} />;
}
