import type { QueryClient } from "@tanstack/react-query";
import { loadAccount } from "./use-account";
import type { HomeModule } from "@/features/account/model/home-module";
import { accountQuery } from "@/platform/access/account-query";
import { hasModule } from "@/platform/access/held";

export async function loadHome(queryClient: QueryClient, accountId: string, modules: HomeModule[]) {
  await loadAccount(queryClient, accountId);
  const account = queryClient.getQueryData(accountQuery(accountId).queryKey);
  const yours = modules.filter((module) => hasModule(module.product, account));
  await Promise.all(yours.map((module) => module.loadCard(queryClient, accountId)));
}
