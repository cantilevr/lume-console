import { getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { useChangeLanguages } from "@/features/account/api/use-change-languages";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

function renderChange(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useChangeLanguages(accountId), { wrapper });
  return { result, queryClient };
}

describe("useChangeLanguages", () => {
  it("names its permission", () => {
    // when
    const { result } = renderChange(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:languages:change");
  });

  it("puts the answer in the cache, and gives it back as account's model", async () => {
    // given
    const account = anAccount({ version: 1 });
    const changed = anAccount({ ...account, languages: ["en", "pt"], version: 2 });
    api.use(answer("put", `/accounts/${account.id}/languages`, changed));
    const { result, queryClient } = renderChange(account.id);
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);

    // when
    const answered = await act(() => result.current.run({ languages: ["en", "pt"], version: 1 }));

    // then
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(changed);
    expect(answered).toEqual({ ...changed, permissions: undefined });
  });
});
