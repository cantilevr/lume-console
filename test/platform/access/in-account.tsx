import type { AccountProduct, AccountResponse, Permission } from "@cantilevr/lume-api-client";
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
import { accessChanged } from "@/app/router";
import { accountQuery } from "@/platform/access/account-query";
import { needs, needsModule } from "@/platform/access/needs";
import { makeQueryClient } from "@/platform/api/query-client";
import { PageError } from "@/platform/errors/page-error";
import { answer } from "@/platform/testing/api";
import { api } from "@/platform/testing/api";

type Options = {
  needing?: Permission;
  needingModule?: AccountProduct;
  loaded?: boolean;
  load?: () => Promise<unknown>;
};

export function renderInAccount(
  account: AccountResponse,
  page: () => React.ReactNode,
  { needing, needingModule, loaded = true, load }: Options = {},
) {
  const queryClient = makeQueryClient({
    onSessionEnded: vi.fn(),
    onAccessChanged: (changed) => accessChanged(router as never, changed),
  });

  if (loaded) api.use(answer("get", `/accounts/${account.id}`, account));

  const root = createRootRoute({ component: InTheShell });
  const inAccount = createRoute({
    getParentRoute: () => root,
    path: "/accounts/$accountId",
    loader: ({ params }) =>
      queryClient.query({ ...accountQuery(params.accountId), staleTime: "static" }),
    errorComponent: () => <h1>The account's own failure</h1>,
  });
  const home = createRoute({ getParentRoute: () => inAccount, path: "/" });
  const guarded = createRoute({
    getParentRoute: () => inAccount,
    path: "/page",
    beforeLoad: async ({ params }) => {
      if (needingModule) await needsModule(queryClient, params.accountId, needingModule);
      if (needing) await needs(queryClient, params.accountId, needing);
    },
    loader: load,
    component: page,
  });
  const router = createRouter({
    routeTree: root.addChildren([inAccount.addChildren([home, guarded])]),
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
