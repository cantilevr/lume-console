import { describe, expect, it } from "vitest";
import type { Authorization } from "@/features/identity/model/authorization";
import { vouchingHost } from "@/features/identity/model/authorization";

const authorization: Authorization = {
  id: "0b6f5f3e-8c1d-4f6a-9d2e-3a7b5c9e1f20",
  clientId: "https://claude.ai/oauth/claude-code-client-metadata",
  clientKind: "metadata-document",
  clientName: "Claude",
  redirectHost: "claude.ai",
  expiresAt: "2026-12-21T10:10:00Z",
};

describe("vouchingHost", () => {
  it("is the host of the agent's metadata document", () => {
    // when
    const host = vouchingHost(authorization);

    // then
    expect(host).toBe("claude.ai");
  });

  it("is none for an agent that registered itself", () => {
    // when
    const host = vouchingHost({ ...authorization, clientId: "a1b2", clientKind: "registered" });

    // then
    expect(host).toBeNull();
  });
});
