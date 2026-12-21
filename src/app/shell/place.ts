export type Place =
  | { section?: "settings"; page: "home" | "details" | "sharedLink" | "languages" | "agents" }
  | { section: "cellar"; page?: "wines" }
  | { section: "cellar"; parent: "wines"; page: "addWine" | "wine" };
