import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAuthorization } from "../../../builders/identity";
import { isAuthorizationId, useAuthorization } from "@/features/identity/api/use-authorization";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

describe("useAuthorization", () => {
  it("reads the agent's request from GET /identity/authorizations/{id}, as identity's model", async () => {
    // given
    const authorization = anAuthorization();
    api.use(answer("get", `/identity/authorizations/${authorization.id}`, authorization));
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useAuthorization(authorization.id), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual({
        id: authorization.id,
        clientId: "https://claude.ai/oauth/claude-code-client-metadata",
        clientKind: "metadata-document",
        clientName: "Claude",
        redirectHost: "claude.ai",
        expiresAt: "2026-12-21T10:10:00Z",
      }),
    );
  });
});

describe("isAuthorizationId", () => {
  it.each([
    ["a UUID", "0b6f5f3e-8c1d-4f6a-9d2e-3a7b5c9e1f20", true],
    ["any other text", "not-an-id", false],
    ["nothing", undefined, false],
  ])("is %s", (_, id, isOne) => {
    // when
    const result = isAuthorizationId(id);

    // then
    expect(result).toBe(isOne);
  });
});
