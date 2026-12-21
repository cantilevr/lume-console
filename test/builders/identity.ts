import type { AgentResponse, AuthorizationResponse, MeResponse } from "@cantilevr/lume-api-client";

export function aMe(me: Partial<MeResponse> = {}): MeResponse {
  return {
    id: crypto.randomUUID(),
    email: "ana@casaferreira.pt",
    name: "Ana Ferreira",
    language: "en",
    ...me,
  };
}

export function anAuthorization(
  authorization: Partial<AuthorizationResponse> = {},
): AuthorizationResponse {
  return {
    id: crypto.randomUUID(),
    clientId: "https://claude.ai/oauth/claude-code-client-metadata",
    clientKind: "metadata-document",
    clientName: "Claude",
    redirectHost: "claude.ai",
    expiresAt: "2026-12-21T10:10:00Z",
    ...authorization,
  };
}

export function anAgent(agent: Partial<AgentResponse> = {}): AgentResponse {
  return {
    id: crypto.randomUUID(),
    clientName: "Claude",
    redirectHost: "claude.ai",
    personId: crypto.randomUUID(),
    personName: "Ana Ferreira",
    connectedAt: "2026-12-17T10:00:00Z",
    lastUsedAt: "2026-12-18T09:42:00Z",
    ...agent,
  };
}
