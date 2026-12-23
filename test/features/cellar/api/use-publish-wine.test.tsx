import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { usePublishWine } from "@/features/cellar/api/use-publish-wine";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, API_URL, refuse } from "@/platform/testing/api";

async function renderusePublishWine(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(() => usePublishWine(accountId, wineId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());

  return { result, queryClient };
}

describe("usePublishWine", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderusePublishWine(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:wines:publish");
  });

  it("sends the version in the cache, puts the answer in the cache, and loads the account's wines again, and gives it back as cellar's model", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ status: "DRAFT", version: 3 });
    const answered = { ...wine, status: "PUBLISHED" as const, version: 4 };
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const { result, queryClient } = await renderusePublishWine(accountId, wine.id);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([wine])));
    await queryClient.infiniteQuery(winesQuery(accountId));
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    const sent: unknown[] = [];
    api.use(
      http.put(`${API_URL}${path}/published`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(answered);
      }),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([answered])),
    );

    // when
    const mapped = await act(() => result.current.run());

    // then
    expect(sent).toEqual([{ version: 3 }]);
    expect(mapped).toEqual(answered);
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(answered);
    expect(queryClient.getQueryData(winesQuery(accountId).queryKey)?.pages[0].items).toEqual([
      answered,
    ]);
  });

  it("loads the wine again when it changed elsewhere", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ status: "DRAFT", version: 3 });
    const changed = { ...wine, producer: "Niepoort", version: 4 };
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const { result, queryClient } = await renderusePublishWine(accountId, wine.id);
    api.use(answer("get", path, wine));
    await queryClient.query(wineQuery(accountId, wine.id));
    api.use(
      refuse("put", `${path}/published`, 409, "conflict.stale"),
      answer("get", path, changed),
    );

    // when
    const running = act(() => result.current.run());

    // then
    await expect(running).rejects.toMatchObject({ code: "conflict.stale" });
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(changed);
  });
});
