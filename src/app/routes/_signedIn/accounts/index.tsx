import { createFileRoute, redirect } from "@tanstack/react-router";
import i18next from "i18next";
import { ChooseAccountPage, ChooseAccountSkeleton, startingPoint } from "@/features/account";
import { UnreachableFailure } from "@/platform/errors/unreachable-page";

export const Route = createFileRoute("/_signedIn/accounts/")({
  loader: async ({ context }) => {
    const start = await startingPoint(context.queryClient, { usesLast: false });
    if (start === "none") throw redirect({ to: "/" });
    if (start !== "choose") {
      throw redirect({ to: "/accounts/$accountId", params: { accountId: start.home } });
    }
  },
  head: () => ({ meta: [{ title: `${i18next.t("yourAccounts", { ns: "account" })} · lume` }] }),
  pendingComponent: ChooseAccountSkeleton,
  errorComponent: UnreachableFailure,
  component: ChooseAccountPage,
});
