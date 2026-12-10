import type { HomeModule } from "@/features/account";
import { CellarCard, loadWineCounts } from "@/features/cellar";

export const modules: HomeModule[] = [
  { product: "cellar", card: CellarCard, loadCard: loadWineCounts },
];
