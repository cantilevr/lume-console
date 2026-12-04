import { createFileRoute } from "@tanstack/react-router";
import { needs } from "@/platform/access/needs";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/settings/details")({
  staticData: { place: { section: "settings", page: "details" } },
  beforeLoad: ({ context, params }) =>
    needs(context.queryClient, params.accountId, "account:accounts:view"),
});
