import { createFileRoute } from "@tanstack/react-router";
import i18next from "i18next";
import { accountName } from "@/features/account";
import { needsModule } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar")({
  staticData: { place: { section: "cellar" } },
  beforeLoad: ({ context, params }) => needsModule(context.queryClient, params.accountId, "cellar"),
  head: ({ match, params }) => ({
    meta: [
      {
        title: `${i18next.t("cellar", { ns: "platform" })} · ${accountName(match.context.queryClient, params.accountId)} · lume`,
      },
    ],
  }),
});
