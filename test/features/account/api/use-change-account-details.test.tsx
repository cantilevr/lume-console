import { getGetAccountQueryKey, getListMyAccountsQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { useChangeAccountDetails } from "@/features/account/api/use-change-account-details";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

async function renderChange(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={routerShowing(children)} />
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useChangeAccountDetails(accountId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
  return { result, queryClient };
}

function routerShowing(children: ReactNode) {
  const root = createRootRoute({ component: () => children });
  return createRouter({ routeTree: root, history: createMemoryHistory() });
}

describe("useChangeAccountDetails", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderChange(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:details:change");
  });

  it("puts the answer in the cache, and marks your accounts stale, and gives it back as account's model", async () => {
    // given
    const account = anAccount({ version: 1 });
    const changed = { ...account, name: "Adega Ferreira", version: 2 };
    api.use(answer("patch", `/accounts/${account.id}`, changed));
    const { result, queryClient } = await renderChange(account.id);
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);
    queryClient.setQueryData(getListMyAccountsQueryKey(), aPageOf([account]));

    // when
    const answered = await act(() => result.current.run({ name: "Adega Ferreira", version: 1 }));

    // then
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(changed);
    expect(answered).toEqual({ ...changed, permissions: undefined });
    expect(queryClient.getQueryState(getListMyAccountsQueryKey())?.isInvalidated).toBe(true);
  });
});
