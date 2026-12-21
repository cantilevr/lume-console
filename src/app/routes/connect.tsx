import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import i18next from "i18next";
import {
  ConnectGone,
  ConnectLoading,
  ConnectPage,
  connectRequestOf,
  type ConnectSearch,
  loadConnect,
} from "@/features/account";
import { isGoneAuthorization, loadYouOrSignIn } from "@/features/identity";
import { isApiFailure, isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { PageFailed } from "@/platform/errors/page-failed";
import { UnreachablePage } from "@/platform/errors/unreachable-page";

export const Route = createFileRoute("/connect")({
  validateSearch: (search): ConnectSearch => ({
    authorization: textOf(search.authorization),
    error: textOf(search.error),
  }),
  beforeLoad: async ({ context, search }) => {
    const request = connectRequestOf(search);
    if (request.kind === "pending") {
      const signIn = `/sign-in?authorization=${request.authorizationId}`;
      await loadYouOrSignIn(context.queryClient, signIn);
    }
    return { request };
  },
  loader: ({ context }) => loadConnect(context.queryClient, context.request),
  head: () => ({ meta: [{ title: `${i18next.t("connectPage", { ns: "account" })} · lume` }] }),
  pendingComponent: ConnectLoading,
  errorComponent: ConnectFailure,
  component: ConnectRoute,
});

function textOf(value: unknown) {
  return value === undefined ? undefined : String(value);
}

function ConnectRoute() {
  const request = Route.useRouteContext({ select: (context) => context.request });
  return <ConnectPage request={request} />;
}

function ConnectFailure({ error }: ErrorComponentProps) {
  if (isSignedOut(error)) return null;
  if (isGoneAuthorization(error)) return <ConnectGone isSignedIn />;
  if (isUnreachable(error)) return <UnreachablePage />;
  if (isApiFailure(error)) return <PageFailed error={error} fillsScreen />;
  throw error;
}
