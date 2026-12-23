import type { AccountResponse, MeResponse } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { answer, api, API_URL } from "./api";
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
    onSessionEnded: (signInHref) => endSession(router, signInHref),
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
  const ownAnswers = api.listHandlers();
  api.use(
    answer("get", "/identity/me", me),
    answer("get", "/accounts", { items: accounts, next: null, total: null }),
    ...accounts.map((account) => answer("get", `/accounts/${account.id}`, account)),
    ...accounts.map((account) => noWinesCounted(account.id)),
  );
  api.use(...ownAnswers);
}

function noWinesCounted(accountId: string) {
  return http.get(`${API_URL}/accounts/${accountId}/cellar/wines`, ({ request }) => {
    const query = new URL(request.url).searchParams;
    if (query.get("limit") !== "1" || query.get("count") !== "true") return undefined;
    return HttpResponse.json({ items: [], next: null, total: 0 });
  });
}
