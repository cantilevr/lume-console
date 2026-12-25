import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { DocumentTitle } from "@/app/document-title";
import type { RouterContext } from "@/app/router";
import { NotFoundPage } from "@/platform/errors/not-found-page";
import { Toaster } from "@/ui/sonner";

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

function RootLayout() {
  return (
    <>
      <DocumentTitle />
      <Outlet />
      <Toaster position="bottom-right" />
    </>
  );
}
