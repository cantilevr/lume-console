import type { AccountProduct, Permission } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { accountQuery } from "./account-query";
import { isHeld, isOn, listPermissionOf } from "./held";

export class NoAccess extends Error {}

export class ProductOff extends Error {
  readonly product: AccountProduct;

  constructor(product: AccountProduct) {
    super(product);
    this.product = product;
  }
}

export async function needs(queryClient: QueryClient, accountId: string, permission: Permission) {
  const account = await queryClient.query({ ...accountQuery(accountId), staleTime: "static" });
  if (!isHeld(permission, account)) throw new NoAccess(permission);
}

export async function needsModule(
  queryClient: QueryClient,
  accountId: string,
  product: AccountProduct,
) {
  const account = await queryClient.query({ ...accountQuery(accountId), staleTime: "static" });
  if (!isOn(product, account)) throw new ProductOff(product);

  const permission = listPermissionOf[product];
  if (!permission || !isHeld(permission, account)) throw new NoAccess(permission ?? product);
}

export function isNoAccess(error: unknown): error is NoAccess {
  return error instanceof NoAccess;
}

export function isProductOff(error: unknown): error is ProductOff {
  return error instanceof ProductOff;
}
