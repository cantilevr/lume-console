import { createFileRoute, type ErrorComponentProps, Outlet } from "@tanstack/react-router";
import { loadYouOrSignIn } from "@/features/identity";
import { isUnreachable } from "@/platform/api/failures";
import { UnreachablePage } from "@/platform/errors/unreachable-page";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn")({
  loader: ({ context }) => loadYouOrSignIn(context.queryClient, "/sign-in"),
  pendingComponent: PageSpinner,
  component: Outlet,
  errorComponent: SignedInFailure,
});

function SignedInFailure({ error }: ErrorComponentProps) {
  const isOwnFailure = Route.useMatch().status === "error";
  if (isOwnFailure && isUnreachable(error)) return <UnreachablePage />;
  throw error;
}
