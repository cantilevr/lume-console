import type { AccountProduct } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { loadAccount } from "./use-account";
import { hasModule } from "@/platform/access/held";
import type { Language } from "@/platform/i18n/language";

export type HomeModule = {
  product: AccountProduct;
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
  const account = await loadAccount(queryClient, accountId);
  const yours = modules.filter((module) => hasModule(module.product, account));
  await Promise.all(yours.map((module) => module.loadCard(queryClient, accountId)));
}
