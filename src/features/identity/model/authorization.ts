export type ClientKind = "metadata-document" | "registered";

// An agent's request to work in one of your accounts as you.
export type Authorization = {
  id: string;
  // The address of the agent's metadata document, for a "metadata-document" client.
  clientId: string;
  clientKind: ClientKind;
  clientName: string;
  redirectHost: string;
  expiresAt: string;
};

// Who vouches for the agent: its document's host, or null when it registered itself.
export function vouchingHost({ clientKind, clientId }: Authorization) {
  switch (clientKind) {
    case "metadata-document":
      return new URL(clientId).host;
    case "registered":
      return null;
    default:
      return clientKind satisfies never;
  }
}
