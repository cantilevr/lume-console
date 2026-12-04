import type { AccountResponse, MeResponse } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { answer, api } from "./api";
import { accessChanged, endSession, makeRouter } from "@/app/router";
import { makeQueryClient } from "@/platform/api/query-client";

export type Person = {
  me: MeResponse;
  accounts: AccountResponse[];
};

type Options = {
  as?: Person;
};

export function renderRoute(path: string, { as }: Options = {}) {
  if (as) signIn(as);
  const queryClient = makeQueryClient({
    onSessionEnded: () => endSession(router),
    onAccessChanged: (changed) => accessChanged(router, changed),
  });
  const router = makeRouter(queryClient, createMemoryHistory({ initialEntries: [path] }));
  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
  return { router, queryClient };
}

function signIn({ me, accounts }: Person) {
  api.use(
    answer("get", "/identity/me", me),
    answer("get", "/accounts", { items: accounts, next: null, total: null }),
    ...accounts.map((account) => answer("get", `/accounts/${account.id}`, account)),
  );
}
