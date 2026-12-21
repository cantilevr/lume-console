import type { QueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  type ErrorComponentProps,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { loadYou } from "@/features/identity";
import { isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { UnreachablePage } from "@/platform/errors/unreachable-page";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn")({
  loader: ({ context }) => loadYouOrSignIn(context.queryClient),
  pendingComponent: PageSpinner,
  component: Outlet,
  errorComponent: SignedInFailure,
});

async function loadYouOrSignIn(queryClient: QueryClient) {
  try {
    await loadYou(queryClient);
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
