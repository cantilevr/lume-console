import type { AccountProduct } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { loadAccount } from "./use-account";
import { hasModule } from "@/platform/access/held";

export type HomeModule = {
  product: AccountProduct;
  card: ComponentType<{ accountId: string }>;
  loadCard: (queryClient: QueryClient, accountId: string) => Promise<void>;
};

export async function loadHome(queryClient: QueryClient, accountId: string, modules: HomeModule[]) {
  const account = await loadAccount(queryClient, accountId);
  const yours = modules.filter((module) => hasModule(module.product, account));
  await Promise.all(yours.map((module) => module.loadCard(queryClient, accountId)));
}
