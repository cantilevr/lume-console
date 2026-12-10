import {
  type AccountProduct,
  ownPermissions,
  type Permission,
  permissionOf,
} from "@cantilevr/lume-api-client";

type Holder = { permissions: Permission[]; products: AccountProduct[] } | undefined;

export const listPermissionOf: Partial<Record<AccountProduct, Permission>> = {
  cellar: permissionOf.listWines,
};

export function isHeld(permission: Permission, account: Holder) {
  return (
    ownPermissions.includes(permission) || (account?.permissions.includes(permission) ?? false)
  );
}

export function isOn(product: AccountProduct, account: Holder) {
  return account?.products.includes(product) ?? false;
}

export function hasModule(product: AccountProduct, account: Holder) {
  const permission = listPermissionOf[product];
  return isOn(product, account) && permission !== undefined && isHeld(permission, account);
}
