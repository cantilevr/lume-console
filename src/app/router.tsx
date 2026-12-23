import { QueryClient } from "@tanstack/react-query";
import { createRouter, type RouterHistory } from "@tanstack/react-router";
import i18next from "i18next";
import { toast } from "sonner";
import { routeTree } from "./route-tree.gen";
import type { Place } from "./shell/place";
import { PageError } from "@/platform/errors/page-error";
import { setSentryUser } from "@/platform/errors/sentry";
import { PENDING_MIN_MS, PENDING_MS } from "@/platform/loading/use-delayed-pending";

export type RouterContext = {
  queryClient: QueryClient;
};

export function makeRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    context: { queryClient },
    history,
    defaultPendingMs: PENDING_MS,
    defaultPendingMinMs: PENDING_MIN_MS,
    defaultErrorComponent: PageError,
  });
}

export function endSession(router: ReturnType<typeof makeRouter>, signInHref: string) {
  setSentryUser(null);
  void router.navigate({ href: signInHref, ignoreBlocker: true });
}

export function accessChanged(router: ReturnType<typeof makeRouter>, changed: boolean) {
  if (changed) void router.invalidate();
  toast(i18next.t("accessChanged", { ns: "platform" }), { id: "access-changed" });
}

declare module "@tanstack/react-router" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only an interface
  interface Register {
    router: ReturnType<typeof makeRouter>;
  }

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation merges only an interface
  interface StaticDataRouteOption {
    place?: Place;
  }
}
