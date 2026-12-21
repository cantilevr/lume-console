import type { AccountResponse, MeResponse, Permission } from "@cantilevr/lume-api-client";
import { anAccount } from "./account";
import { aMe } from "./identity";
import type { Person } from "@/platform/testing/render-route";

const everyOwnerPermission: Permission[] = [
  "account:accounts:view",
  "account:address:claim",
  "account:details:change",
  "account:languages:change",
  "account:logo:change",
  "account:logo:remove",
  "account:logo:upload",
  "cellar:photos:change",
  "cellar:photos:remove",
  "cellar:photos:upload",
  "cellar:sheets:change",
  "cellar:sheets:remove",
  "cellar:sheets:upload",
  "cellar:wines:add",
  "cellar:wines:change",
  "cellar:wines:list",
  "cellar:wines:publish",
  "cellar:wines:remove",
  "cellar:wines:unpublish",
  "cellar:wines:view",
  "identity:agents:connect",
  "identity:agents:disconnect",
  "identity:agents:list",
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

export function anOwnerWithout(
  missing: Permission[],
  account: Partial<AccountResponse> = {},
): Person {
  const permissions = everyOwnerPermission.filter((each) => !missing.includes(each));
  return aPerson({ accounts: [anAccount({ ...account, permissions })] });
}
