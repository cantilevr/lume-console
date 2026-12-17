import { getGetAccountQueryKey, getListMyAccountsQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { useChangeLogo } from "@/features/account/api/use-change-logo";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

function renderChange(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useChangeLogo(accountId), { wrapper });
  return { result, queryClient };
}

describe("useChangeLogo", () => {
  it("names its permission", () => {
    // when
    const { result } = renderChange(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:logo:change");
  });

  it("puts the answer in the cache, and marks your accounts stale, and gives it back as account's model", async () => {
    // given
    const account = anAccount({ version: 1 });
    const changed = { ...account, logoUrl: "http://files.lume.test/logo.png", version: 2 };
    api.use(answer("put", `/accounts/${account.id}/logo`, changed));
    const { result, queryClient } = renderChange(account.id);
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);
    queryClient.setQueryData(getListMyAccountsQueryKey(), aPageOf([account]));

    // when
    const answered = await act(() => result.current.run({ key: "pending/key", version: 1 }));

    // then
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(changed);
    expect(answered).toEqual({ ...changed, permissions: undefined });
    expect(queryClient.getQueryState(getListMyAccountsQueryKey())?.isInvalidated).toBe(true);
  });
});
