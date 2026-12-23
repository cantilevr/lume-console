import { createHash, randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { API_URL } from "./services.ts";

export const AGENT_REDIRECT_URI = "http://127.0.0.1:33418/callback";

export async function registerAgent(page: Page): Promise<string> {
  const response = await page.request.post(`${API_URL}/oauth/register`, {
    data: { client_name: "Test agent", redirect_uris: [AGENT_REDIRECT_URI] },
  });
  expect(response.status()).toBe(201);
  const { client_id } = (await response.json()) as { client_id: string };
  return client_id;
}

export function authorizeUrl(clientId: string, state: string) {
  const verifier = randomBytes(32).toString("base64url");
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: AGENT_REDIRECT_URI,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    state,
    resource: `${API_URL}/mcp`,
  });

  return { url: `${API_URL}/oauth/authorize?${params}`, verifier };
}

export async function exchangeCode(
  page: Page,
  clientId: string,
  code: string,
  verifier: string,
): Promise<string> {
  const response = await page.request.post(`${API_URL}/oauth/token`, {
    form: {
      grant_type: "authorization_code",
      code,
      redirect_uri: AGENT_REDIRECT_URI,
      client_id: clientId,
      code_verifier: verifier,
    },
  });
  expect(response.status()).toBe(200);
  const { access_token } = (await response.json()) as { access_token: string };
  return access_token;
}

export async function mcpStatusWith(page: Page, accessToken: string): Promise<number> {
  const response = await page.request.post(`${API_URL}/mcp`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json, text/event-stream",
    },
    data: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "lume-console-e2e", version: "1" },
      },
    },
  });
  return response.status();
}

export async function answerAsTheAgent(page: Page) {
  await page.route(`${AGENT_REDIRECT_URI}**`, (route) =>
    route.fulfill({ contentType: "text/plain", body: "The agent" }),
  );
}
