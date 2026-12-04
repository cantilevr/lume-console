import { ownPermissions, type Permission } from "@cantilevr/lume-api-client";

type Holder = { permissions: Permission[] } | undefined;

export function isHeld(permission: Permission, account: Holder) {
  return (
    ownPermissions.includes(permission) || (account?.permissions.includes(permission) ?? false)
  );
}
