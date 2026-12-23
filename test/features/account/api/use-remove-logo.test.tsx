import { getGetAccountQueryKey, getListMyAccountsQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { useRemoveLogo } from "@/features/account/api/use-remove-logo";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL } from "@/platform/testing/api";

function renderRemove(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useRemoveLogo(accountId), { wrapper });
  return { result, queryClient };
}

describe("useRemoveLogo", () => {
  it("names its permission", () => {
    // when
    const { result } = renderRemove(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:logo:remove");
  });

  it("sends the version, puts the answer in the cache, and marks your accounts stale, and gives it back as account's model", async () => {
    // given
    const account = anAccount({ logoUrl: "http://files.lume.test/logo.png", version: 4 });
    const removed = { ...account, logoUrl: null, version: 5 };
    const queries: string[] = [];
    api.use(
      http.delete(`${API_URL}/accounts/${account.id}/logo`, ({ request }) => {
        queries.push(new URL(request.url).search);
        return HttpResponse.json(removed);
      }),
    );
    const { result, queryClient } = renderRemove(account.id);
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);
    queryClient.setQueryData(getListMyAccountsQueryKey(), aPageOf([account]));

    // when
    const answered = await act(() => result.current.run(4));

    // then
    expect(queries).toEqual(["?version=4"]);
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(removed);
    expect(answered).toEqual({ ...removed, permissions: undefined });
    expect(queryClient.getQueryState(getListMyAccountsQueryKey())?.isInvalidated).toBe(true);
  });
});
