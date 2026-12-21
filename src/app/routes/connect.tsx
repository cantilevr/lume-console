import type { QueryClient } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps, redirect } from "@tanstack/react-router";
import i18next from "i18next";
import {
  ConnectGone,
  ConnectLoading,
  ConnectPage,
  connectRequestOf,
  loadConnect,
} from "@/features/account";
import { isGoneAuthorization, loadYou } from "@/features/identity";
import { isUnreachable } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";
import { UnreachablePage } from "@/platform/errors/unreachable-page";

type ConnectSearch = {
  authorization?: string;
  error?: string;
};

export const Route = createFileRoute("/connect")({
  validateSearch: (search): ConnectSearch => ({
    authorization: textOf(search.authorization),
    error: textOf(search.error),
  }),
  beforeLoad: async ({ context, search }) => {
    const request = connectRequestOf(search);
    if (request.kind === "pending")
      await loadYouOrSignIn(context.queryClient, request.authorizationId);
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

async function loadYouOrSignIn(queryClient: QueryClient, authorization: string) {
  try {
    await loadYou(queryClient);
  } catch (error) {
    if (isSignedOut(error)) {
      throw redirect({ href: `/sign-in?authorization=${authorization}` });
    }
    throw error;
  }
}

function ConnectRoute() {
  const request = Route.useRouteContext({ select: (context) => context.request });
  return <ConnectPage request={request} />;
}

function ConnectFailure({ error }: ErrorComponentProps) {
  if (isSignedOut(error)) return null;
  if (isGoneAuthorization(error)) return <ConnectGone />;
  if (isUnreachable(error)) return <UnreachablePage />;
  throw error;
}
