import { type ErrorComponentProps } from "@tanstack/react-router";
import { PageBug } from "./page-bug";
import { PageFailed } from "./page-failed";
import { isNoAccess, isProductOff } from "@/platform/access/needs";
import { NoAccessPage } from "@/platform/access/no-access-page";
import { ProductOffPage } from "@/platform/access/product-off-page";
import { isApiFailure } from "@/platform/api/failures";
import { isSignedOut } from "@/platform/api/session";

export function PageError({ error }: ErrorComponentProps) {
  if (isNoAccess(error)) return <NoAccessPage />;
  if (isProductOff(error)) return <ProductOffPage product={error.product} />;
  if (isSignedOut(error)) return null;
  if (isApiFailure(error)) return <PageFailed error={error} />;
  return <PageBug error={error} />;
}
