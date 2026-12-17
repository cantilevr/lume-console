import type { AccountResponse } from "@cantilevr/lume-api-client";

export function anAccount(account: Partial<AccountResponse> = {}): AccountResponse {
  return {
    id: crypto.randomUUID(),
    name: "Casa Ferreira",
    languages: ["pt"],
    logoUrl: null,
    address: null,
    whatsapp: "+351912345678",
    products: ["cellar", "menu"],
    permissions: ["account:accounts:view"],
    version: 1,
    ...account,
  };
}

export function aPageOf<Item>(items: Item[], next: string | null = null) {
  return { items, next, total: null };
}

/** An account as account's model gives it: the answer without its permissions, which useAccess reads. */
export function shownOf(account: AccountResponse) {
  const { id, name, address, logoUrl, whatsapp, languages, products, version } = account;
  return { id, name, address, logoUrl, whatsapp, languages, products, version };
}
