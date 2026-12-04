import { ErrorComponent, type ErrorComponentProps } from "@tanstack/react-router";
import { isNoAccess } from "@/platform/access/needs";
import { NoAccessPage } from "@/platform/access/no-access-page";

export function PageError({ error }: ErrorComponentProps) {
  if (isNoAccess(error)) return <NoAccessPage />;
  return <ErrorComponent error={error} />;
}
