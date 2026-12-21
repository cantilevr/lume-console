import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useAllowAuthorization } from "@/features/identity/api/use-allow-authorization";
import { makeQueryClient } from "@/platform/api/query-client";

describe("useAllowAuthorization", () => {
  it("names its permission", () => {
    // given
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useAllowAuthorization(crypto.randomUUID()), { wrapper });

    // then
    expect(result.current.permission).toBe("identity:agents:connect");
  });
});
