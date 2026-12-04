import type { AccountResponse, MeResponse, Permission } from "@cantilevr/lume-api-client";
import { anAccount } from "./account";
import { aMe } from "./identity";
import type { Person } from "@/platform/testing/render-route";

const everyOwnerPermission: Permission[] = [
  "account:accounts:view",
  "account:details:change",
  "account:logo:change",
  "account:logo:remove",
  "account:logo:upload",
];

export function aPerson({
  me = aMe(),
  accounts = [],
}: { me?: MeResponse; accounts?: AccountResponse[] } = {}): Person {
  return { me, accounts };
}

export function anOwner(account: Partial<AccountResponse> = {}): Person {
  return aPerson({ accounts: [anAccount({ ...account, permissions: everyOwnerPermission })] });
}
