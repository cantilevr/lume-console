import { createRootRouteWithContext, HeadContent, Outlet } from "@tanstack/react-router";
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
      <HeadContent />
      <Outlet />
      <Toaster position="bottom-right" />
    </>
  );
}
