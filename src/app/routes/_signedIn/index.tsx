import { createFileRoute, redirect } from "@tanstack/react-router";
import { NoAccountPage, startingPoint } from "@/features/account";
import { UnreachableFailure } from "@/platform/errors/unreachable-page";

export const Route = createFileRoute("/_signedIn/")({
  loader: async ({ context }) => {
    const start = await startingPoint(context.queryClient, { usesLast: true });
    if (start === "choose") throw redirect({ to: "/accounts" });
    if (start !== "none") {
      throw redirect({ to: "/accounts/$accountId", params: { accountId: start.home } });
    }
  },
  errorComponent: UnreachableFailure,
  component: NoAccountPage,
});
