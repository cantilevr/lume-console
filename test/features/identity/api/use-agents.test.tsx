import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { type ReactNode, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAgent } from "../../../builders/identity";
import { useAgents } from "@/features/identity/api/use-agents";
import { makeQueryClient } from "@/platform/api/query-client";
import { answer, api } from "@/platform/testing/api";

describe("useAgents", () => {
  it("reads the account's agents from GET /accounts/{id}/identity/agents, in order, as identity's model", async () => {
    // given
    const accountId = crypto.randomUUID();
    const claude = anAgent();
    const chatgpt = anAgent({ clientName: "ChatGPT", redirectHost: "chatgpt.com" });
    api.use(answer("get", `/accounts/${accountId}/identity/agents`, [claude, chatgpt]));
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <Suspense>{children}</Suspense>
      </QueryClientProvider>
    );

    // when
    const { result } = renderHook(() => useAgents(accountId), { wrapper });

    // then
    await waitFor(() =>
      expect(result.current).toEqual([
        {
          id: claude.id,
          clientName: "Claude",
          redirectHost: "claude.ai",
          personName: "Ana Ferreira",
          connectedAt: "2026-12-17T10:00:00Z",
          lastUsedAt: "2026-12-18T09:42:00Z",
        },
        {
          id: chatgpt.id,
          clientName: "ChatGPT",
          redirectHost: "chatgpt.com",
          personName: "Ana Ferreira",
          connectedAt: "2026-12-17T10:00:00Z",
          lastUsedAt: "2026-12-18T09:42:00Z",
        },
      ]),
    );
  });
});
