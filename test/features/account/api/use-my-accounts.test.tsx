import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { useMyAccounts } from "@/features/account/api/use-my-accounts";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL } from "@/platform/testing/api";

describe("useMyAccounts", () => {
  it("reads every page of your accounts, 200 at a time, in the API's order, as account's model", async () => {
    // given
    const adega = anAccount({ name: "Adega do Porto" });
    const casa = anAccount({ name: "Casa Ferreira" });
    const asked: string[] = [];
    api.use(
      http.get(`${API_URL}/accounts`, ({ request }) => {
        const query = new URL(request.url).searchParams;
        asked.push(query.toString());
        return HttpResponse.json(
          query.get("after") ? aPageOf([casa]) : aPageOf([adega], "next-page"),
        );
      }),
    );
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useMyAccounts(), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual([
        { ...adega, permissions: undefined },
        { ...casa, permissions: undefined },
      ]),
    );
    expect(asked).toEqual(["limit=200", "limit=200&after=next-page"]);
  });
});
