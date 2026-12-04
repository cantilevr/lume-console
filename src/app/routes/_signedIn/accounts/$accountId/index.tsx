import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_signedIn/accounts/$accountId/")({
  staticData: { place: { page: "home" } },
});
