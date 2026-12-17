import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { loadAccount } from "./use-account";
import type { Product } from "@/features/account/model/account";
import { accountQuery } from "@/platform/access/account-query";
import { hasModule } from "@/platform/access/held";
import type { Language } from "@/platform/i18n/language";

export type HomeModule = {
  product: Product;
  card: ComponentType<{ accountId: string }>;
  loadCard: (queryClient: QueryClient, accountId: string) => Promise<void>;
  linkLine?: ComponentType<{ link: string; hasWhatsapp: boolean; asValue: boolean }>;
  namedOnlyIn?: NamedOnlyIn;
};

export type NamedOnlyIn = {
  count: (queryClient: QueryClient, accountId: string, language: Language) => Promise<number>;
  Sentence: ComponentType<{ count: number | null; language: Language }>;
};

export async function loadHome(queryClient: QueryClient, accountId: string, modules: HomeModule[]) {
  await loadAccount(queryClient, accountId);
  const account = queryClient.getQueryData(accountQuery(accountId).queryKey);
  const yours = modules.filter((module) => hasModule(module.product, account));
  await Promise.all(yours.map((module) => module.loadCard(queryClient, accountId)));
}
