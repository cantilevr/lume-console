import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { useConnectableAccounts } from "@/features/account/api/use-connectable-accounts";
import { rememberLastAccount } from "@/features/account/storage/last-account";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

const connectable = (name: string) =>
  anAccount({ name, permissions: ["account:accounts:view", "identity:agents:connect"] });

function renderConnectable() {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense>{children}</Suspense>
    </QueryClientProvider>
  );
  return renderHook(() => useConnectableAccounts(), { wrapper });
}

describe("useConnectableAccounts", () => {
  it("gives the accounts holding identity:agents:connect, in the API's order, as account's model", async () => {
    // given
    const adega = connectable("Adega do Porto");
    const casa = connectable("Casa Ferreira");
    const quinta = anAccount({ name: "Quinta do Vale", permissions: ["account:accounts:view"] });
    api.use(answer("get", "/accounts", aPageOf([adega, quinta, casa])));

    // when
    const { result } = renderConnectable();

    // then
    await waitFor(() =>
      expect(result.current.accounts).toEqual([
        { ...adega, permissions: undefined },
        { ...casa, permissions: undefined },
      ]),
    );
  });

  it("starts on the last account you opened when it's among them", async () => {
    // given
    const adega = connectable("Adega do Porto");
    const casa = connectable("Casa Ferreira");
    rememberLastAccount(casa.id);
    api.use(answer("get", "/accounts", aPageOf([adega, casa])));

    // when
    const { result } = renderConnectable();

    // then
    await waitFor(() => expect(result.current.startsOn).toBe(casa.id));
  });

  it("starts on the first when the last account you opened isn't among them", async () => {
    // given
    const adega = connectable("Adega do Porto");
    const quinta = anAccount({ permissions: ["account:accounts:view"] });
    rememberLastAccount(quinta.id);
    api.use(answer("get", "/accounts", aPageOf([adega, quinta])));

    // when
    const { result } = renderConnectable();

    // then
    await waitFor(() => expect(result.current.startsOn).toBe(adega.id));
  });

  it("starts on none when there are none", async () => {
    // given
    api.use(answer("get", "/accounts", aPageOf([anAccount()])));

    // when
    const { result } = renderConnectable();

    // then
    await waitFor(() => expect(result.current).toEqual({ accounts: [], startsOn: null }));
  });
});
