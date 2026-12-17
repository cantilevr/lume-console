import { getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { useClaimAddress } from "@/features/account/api/use-claim-address";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

function renderClaim(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useClaimAddress(accountId), { wrapper });
  return { result, queryClient };
}

describe("useClaimAddress", () => {
  it("names its permission", () => {
    // when
    const { result } = renderClaim(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:address:claim");
  });

  it("puts the answer in the cache, and gives it back as account's model", async () => {
    // given
    const account = anAccount();
    const claimed = anAccount({ ...account, address: "quinta-x" });
    api.use(answer("put", `/accounts/${account.id}/address`, claimed));
    const { result, queryClient } = renderClaim(account.id);
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);

    // when
    const answered = await act(() => result.current.run({ address: "quinta-x" }));

    // then
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(claimed);
    expect(answered).toEqual({ ...claimed, permissions: undefined });
  });
});
