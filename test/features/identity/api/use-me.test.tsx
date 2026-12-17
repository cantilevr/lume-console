import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { useMe } from "@/features/identity/api/use-me";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

describe("useMe", () => {
  it("reads you from GET /identity/me, as identity's model", async () => {
    // given
    const me = aMe();
    api.use(answer("get", "/identity/me", me));
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useMe(), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual({
        id: me.id,
        email: me.email,
        name: me.name,
        language: me.language,
      }),
    );
  });
});
