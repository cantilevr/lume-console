import type { HomeModule } from "@/features/account";
import {
  CellarCard,
  CellarLinkLine,
  countNamedOnlyIn,
  loadWineCounts,
  WinesDrafted,
} from "@/features/cellar";

export const modules: HomeModule[] = [
  {
    product: "cellar",
    card: CellarCard,
    loadCard: loadWineCounts,
    linkLine: CellarLinkLine,
    namedOnlyIn: { count: countNamedOnlyIn, Sentence: WinesDrafted },
  },
];
