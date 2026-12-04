import type { AccountResponse, Permission } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { vi } from "vitest";
import { accountQuery } from "@/platform/access/account-query";
import { needs } from "@/platform/access/needs";
import { makeQueryClient } from "@/platform/api/query-client";
import { PageError } from "@/platform/errors/page-error";

type Options = {
  needing?: Permission;
};

export function renderInAccount(
  account: AccountResponse,
  page: () => React.ReactNode,
  { needing }: Options = {},
) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  queryClient.setQueryData(accountQuery(account.id).queryKey, account);
  const root = createRootRoute({ component: InTheShell });
  const home = createRoute({ getParentRoute: () => root, path: "/accounts/$accountId" });
  const guarded = createRoute({
    getParentRoute: () => root,
    path: "/accounts/$accountId/page",
    beforeLoad: ({ params }) =>
      needing ? needs(queryClient, params.accountId, needing) : undefined,
    component: page,
  });
  const router = createRouter({
    routeTree: root.addChildren([home, guarded]),
    history: createMemoryHistory({ initialEntries: [`/accounts/${account.id}/page`] }),
    defaultErrorComponent: PageError,
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, queryClient };
}

function InTheShell() {
  return (
    <main>
      <Outlet />
    </main>
  );
}
