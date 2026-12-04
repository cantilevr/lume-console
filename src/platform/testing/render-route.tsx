import type { MeResponse } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { answer, api } from "./api";
import { endSession, makeRouter } from "@/app/router";
import { makeQueryClient } from "@/platform/api/query-client";

type Options = {
  as?: MeResponse;
};

export function renderRoute(path: string, { as }: Options = {}) {
  if (as) api.use(answer("get", "/identity/me", as));
  const queryClient = makeQueryClient(() => endSession(router));
  const router = makeRouter(queryClient, createMemoryHistory({ initialEntries: [path] }));
  render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
  return { router, queryClient };
}
