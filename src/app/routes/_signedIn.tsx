import type { QueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { meQuery } from "@/features/identity";
import { isSignedOut } from "@/platform/api/session";
import { setSentryUser } from "@/platform/errors/sentry";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn")({
  loader: ({ context }) => loadYou(context.queryClient),
  pendingComponent: PageSpinner,
  component: Outlet,
});

async function loadYou(queryClient: QueryClient) {
  try {
    const me = await queryClient.ensureQueryData(meQuery());
    setSentryUser(me.id);
  } catch (error) {
    if (isSignedOut(error)) throw redirect({ href: "/sign-in" });
    throw error;
  }
}
