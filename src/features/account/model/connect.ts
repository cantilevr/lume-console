import type { Account } from "./account";

export type ConnectSearch = {
  authorization?: string;
  error?: string;
};

export type ConnectRequest =
  { kind: "invalid" } | { kind: "gone" } | { kind: "pending"; authorizationId: string };

export type ConnectableAccounts = {
  accounts: Account[];
  startsOn: string | null;
};

export type ConnectAnswer = "allow" | "cancel";
