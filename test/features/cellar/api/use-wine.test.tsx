import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { loadWine, useWineTitle, wineQuery, wineTitleIn } from "@/features/cellar/api/use-wine";
import { accountQuery } from "@/platform/access/account-query";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

function aQueryClient() {
  return makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
}

describe("loadWine", () => {
  it("refuses an id that isn't a wine's as not found, calling nothing", async () => {
    // when
    const loading = loadWine(aQueryClient(), crypto.randomUUID(), "not-a-wine");

    // then
    await expect(loading).rejects.toMatchObject({ isNotFound: true });
  });
});

describe("the wine's title", () => {
  it("is the wine's, once it's loaded", async () => {
    // given
    const account = anAccount();
    const wine = aWine({ producer: "Niepoort", name: null, vintage: 2017 });
    const queryClient = aQueryClient();
    queryClient.setQueryData(accountQuery(account.id).queryKey, account);
    api.use(answer("get", `/accounts/${account.id}/cellar/wines/${wine.id}`, wine));

    // when
    await loadWine(queryClient, account.id, wine.id);

    // then
    expect(wineTitleIn(queryClient, account.id, wine.id)).toBe("Niepoort 2017");
  });

  it("is Wine before it's loaded", () => {
    // when
    const title = wineTitleIn(aQueryClient(), crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(title).toBe("Wine");
  });

  it("follows the wine in the cache", async () => {
    // given
    const account = anAccount();
    const wine = aWine({ producer: "Niepoort", name: null, vintage: null });
    const queryClient = aQueryClient();
    queryClient.setQueryData(accountQuery(account.id).queryKey, account);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useWineTitle(account.id, wine.id), { wrapper });
    expect(result.current).toBe("Wine");

    // when
    queryClient.setQueryData(wineQuery(account.id, wine.id).queryKey, wine);

    // then
    await waitFor(() => expect(result.current).toBe("Niepoort"));
  });
});
