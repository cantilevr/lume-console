import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import type { Product } from "./account";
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
