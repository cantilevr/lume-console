import { getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { useAccount, useReloadAccount } from "@/features/account/api/use-account";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

function renderWithClient<Result>(hook: () => Result) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense>{children}</Suspense>
    </QueryClientProvider>
  );
  const { result } = renderHook(hook, { wrapper });
  return { result, queryClient };
}

describe("useAccount", () => {
  it("gives the account as account's model, keeping the API's answer in the cache", async () => {
    // given
    const account = anAccount({
      name: "Casa Ferreira",
      address: "casa-ferreira",
      logoUrl: "http://files.lume.test/logo.png",
      whatsapp: "+351912345678",
      languages: ["pt", "en"],
      products: ["cellar"],
      permissions: ["account:accounts:view", "account:details:change"],
      version: 3,
    });
    api.use(answer("get", `/accounts/${account.id}`, account));

    // when
    const { result, queryClient } = renderWithClient(() => useAccount(account.id));

    // then
    await waitFor(() =>
      expect(result.current).toEqual({
        id: account.id,
        name: "Casa Ferreira",
        address: "casa-ferreira",
        logoUrl: "http://files.lume.test/logo.png",
        whatsapp: "+351912345678",
        languages: ["pt", "en"],
        products: ["cellar"],
        version: 3,
      }),
    );
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toEqual(account);
  });
});

describe("useReloadAccount", () => {
  it("reads the account afresh, and gives it as account's model", async () => {
    // given
    const account = anAccount({ version: 1 });
    const latest = anAccount({ ...account, name: "Adega Ferreira", version: 2 });
    api.use(answer("get", `/accounts/${account.id}`, latest));
    const { result, queryClient } = renderWithClient(() => useReloadAccount(account.id));
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);

    // when
    const reloaded = await act(() => result.current());

    // then
    expect(reloaded).toEqual({
      id: account.id,
      name: "Adega Ferreira",
      address: latest.address,
      logoUrl: latest.logoUrl,
      whatsapp: latest.whatsapp,
      languages: latest.languages,
      products: latest.products,
      version: 2,
    });
  });
});
