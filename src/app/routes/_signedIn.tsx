import type { QueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  type ErrorComponentProps,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { meQuery } from "@/features/identity";
import { isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { setSentryUser } from "@/platform/errors/sentry";
import { UnreachablePage } from "@/platform/errors/unreachable-page";
import { changeLanguage } from "@/platform/i18n/language";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn")({
  loader: ({ context }) => loadYou(context.queryClient),
  pendingComponent: PageSpinner,
  component: Outlet,
  errorComponent: SignedInFailure,
});

async function loadYou(queryClient: QueryClient) {
  try {
    const me = await queryClient.query({ ...meQuery(), staleTime: "static" });
    setSentryUser(me.id);
    await changeLanguage(me.language);
  } catch (error) {
    if (isSignedOut(error)) throw redirect({ href: "/sign-in" });
    throw error;
  }
}

function SignedInFailure({ error }: ErrorComponentProps) {
  const isOwnFailure = Route.useMatch().status === "error";
  if (isOwnFailure && isUnreachable(error)) return <UnreachablePage />;
  throw error;
}
