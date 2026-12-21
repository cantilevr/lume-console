export type ClientKind = "metadata-document" | "registered";

export type Authorization = {
  id: string;
  clientId: string;
  clientKind: ClientKind;
  clientName: string;
  redirectHost: string;
  expiresAt: string;
};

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
