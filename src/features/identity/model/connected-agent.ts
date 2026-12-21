export type ConnectedAgent = {
  id: string;
  clientName: string;
  redirectHost: string;
  personName: string;
  connectedAt: string;
  lastUsedAt: string;
};

export function mcpAddressOf(apiUrl: string | undefined, origin: string) {
  const api = new URL(apiUrl ?? "", origin).href.replace(/\/$/, "");
  return `${api}/mcp`;
}
