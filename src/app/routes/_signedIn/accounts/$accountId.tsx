import {
  createFileRoute,
  type ErrorComponentProps,
  Outlet,
  useRouter,
} from "@tanstack/react-router";
import {
  AccountFailedPage,
  AccountNoAccessPage,
  isNoAccessToAccount,
  loadAccount,
} from "@/features/account";
import { isApiFailure, isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn/accounts/$accountId")({
  loader: ({ context, params }) => loadAccount(context.queryClient, params.accountId),
  pendingComponent: PageSpinner,
  errorComponent: AccountFailure,
  component: Outlet,
});

function AccountFailure({ error }: ErrorComponentProps) {
  const router = useRouter();
  const isOwnFailure = Route.useMatch().status === "error";
  if (!isOwnFailure) throw error;
  if (isSignedOut(error)) return null;
  if (isNoAccessToAccount(error)) return <AccountNoAccessPage />;
  if (isApiFailure(error) && isUnreachable(error)) {
    return <AccountFailedPage error={error} onTryAgain={() => router.invalidate()} />;
  }
  throw error;
}
