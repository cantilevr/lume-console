import type { HomeModule } from "@/features/account";
import { CellarCard, countNamedOnlyIn, loadWineCounts, WinesDrafted } from "@/features/cellar";

export const modules: HomeModule[] = [
  {
    product: "cellar",
    card: CellarCard,
    loadCard: loadWineCounts,
    namedOnlyIn: { count: countNamedOnlyIn, Sentence: WinesDrafted },
  },
];
