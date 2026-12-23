import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aWine } from "../../../builders/wine";
import { useChangePhoto } from "@/features/cellar/api/use-change-photo";
import { wineQuery } from "@/features/cellar/api/use-wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api, API_URL, refuse } from "@/platform/testing/api";

async function renderChangePhoto(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(() => useChangePhoto(accountId, wineId), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());

  return { result, queryClient };
}

describe("useChangePhoto", () => {
  it("names its permission", async () => {
    // when
    const { result } = await renderChangePhoto(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:photos:change");
  });

  it("sends the key and the version in the cache, puts the answer in the cache, and loads the account's wines again, and gives it back as cellar's model", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 3 });
    const answered = { ...wine, photoUrl: "http://files.lume.test/photo.png", version: 4 };
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const { result, queryClient } = await renderChangePhoto(accountId, wine.id);
    api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([wine])));
    await queryClient.infiniteQuery(winesQuery(accountId));
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    const sent: unknown[] = [];
    api.use(
      http.put(`${API_URL}${path}/photo`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(answered);
      }),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([answered])),
    );

    // when
    const mapped = await act(() => result.current.run("pending/key"));

    // then
    expect(sent).toEqual([{ key: "pending/key", version: 3 }]);
    expect(mapped).toEqual(answered);
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(answered);
    expect(queryClient.getQueryData(winesQuery(accountId).queryKey)?.pages[0].items).toEqual([
      answered,
    ]);
  });

  it("loads the wine again when it changed elsewhere", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 3 });
    const changed = { ...wine, producer: "Niepoort", version: 4 };
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const { result, queryClient } = await renderChangePhoto(accountId, wine.id);
    api.use(answer("get", path, wine));
    await queryClient.query(wineQuery(accountId, wine.id));
    api.use(refuse("put", `${path}/photo`, 409, "conflict.stale"), answer("get", path, changed));

    // when
    const running = act(() => result.current.run("pending/key"));

    // then
    await expect(running).rejects.toMatchObject({ code: "conflict.stale" });
    expect(queryClient.getQueryData(wineQuery(accountId, wine.id).queryKey)).toEqual(changed);
  });

  it("tells its caller the version it sent and the wine it got", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wine = aWine({ version: 3 });
    const answered = { ...wine, version: 4 };
    const path = `/accounts/${accountId}/cellar/wines/${wine.id}`;
    const onChanged = vi.fn();
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useChangePhoto(accountId, wine.id, onChanged), { wrapper });
    queryClient.setQueryData(wineQuery(accountId, wine.id).queryKey, wine);
    api.use(
      answer("put", `${path}/photo`, answered),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([answered])),
    );

    // when
    await act(() => result.current.run("pending/key"));

    // then
    expect(onChanged).toHaveBeenCalledWith(3, answered);
  });
});
