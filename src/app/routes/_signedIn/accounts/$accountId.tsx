import {
  createFileRoute,
  type ErrorComponentProps,
  Outlet,
  useRouter,
} from "@tanstack/react-router";
import { AccountShell } from "@/app/shell/account-shell";
import {
  AccountFailedPage,
  AccountNoAccessPage,
  isNoAccessToAccount,
  loadAccount,
  loadMyAccounts,
} from "@/features/account";
import { isApiFailure, isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { PageSpinner } from "@/ui/page-spinner";

export const Route = createFileRoute("/_signedIn/accounts/$accountId")({
  loader: ({ context, params }) =>
    Promise.all([
      loadAccount(context.queryClient, params.accountId),
      loadMyAccounts(context.queryClient),
    ]),
  pendingComponent: PageSpinner,
  errorComponent: AccountFailure,
  component: AccountRoute,
});

function AccountRoute() {
  const { accountId } = Route.useParams();
  return (
    <AccountShell accountId={accountId}>
      <Outlet />
    </AccountShell>
  );
}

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
