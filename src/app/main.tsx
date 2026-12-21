import "@/ui/index.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startLanguage } from "./i18n";
import { accessChanged, endSession, makeRouter } from "./router";
import { configureApi } from "@/platform/api/configure-api";
import { makeQueryClient } from "@/platform/api/query-client";
import { watchPointer } from "@/platform/document/watch-pointer";
import { startSentry } from "@/platform/errors/sentry";

startSentry();
watchPointer();
configureApi();
startLanguage();

const queryClient = makeQueryClient({
  onSessionEnded: (signInHref) => endSession(router, signInHref),
  onAccessChanged: (changed) => accessChanged(router, changed),
});
const router = makeRouter(queryClient);

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
