export type Place =
  | { section?: "settings"; page: "home" | "details" | "languages" }
  | { section: "cellar"; page?: "wines" }
  | { section: "cellar"; parent: "wines"; page: "addWine" | "wine" };
