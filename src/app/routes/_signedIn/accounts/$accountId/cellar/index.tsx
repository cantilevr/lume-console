import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/cellar/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/accounts/$accountId/cellar/wines", params, replace: true });
  },
});
