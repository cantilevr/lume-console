import { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { routeTree } from "./route-tree.gen";
import { setSentryUser } from "@/platform/errors/sentry";
import { pendingMinMs, pendingMs } from "@/platform/loading/use-delayed-pending";

export type RouterContext = {
  queryClient: QueryClient;
};

export function makeRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    context: { queryClient },
    history,
    defaultPendingMs: pendingMs,
    defaultPendingMinMs: pendingMinMs,
  });
}

export function endSession(router: ReturnType<typeof makeRouter>) {
  setSentryUser(null);
  void router.navigate({ href: "/sign-in?ended" });
}

declare module "@tanstack/react-router" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only an interface
  interface Register {
    router: ReturnType<typeof makeRouter>;
  }
}
