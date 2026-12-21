import type { Account } from "./account";

// What the connect page was opened with: a request the API refused, one it can't be, or one to load.
export type ConnectRequest =
  { kind: "invalid" } | { kind: "gone" } | { kind: "pending"; authorizationId: string };

// The accounts where you may connect an agent, and the one the page starts on.
export type ConnectableAccounts = {
  accounts: Account[];
  startsOn: string | null;
};
