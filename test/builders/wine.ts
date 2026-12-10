import type { WineResponse } from "@cantilevr/lume-api-client";

export function aWine(wine: Partial<WineResponse> = {}): WineResponse {
  return {
    id: crypto.randomUUID(),
    status: "DRAFT",
    producer: "Quinta do Crasto",
    name: { pt: "Reserva Vinhas Velhas" },
    region: "Douro",
    grapes: ["Touriga Nacional", "Touriga Franca"],
    vintage: 2020,
    alcohol: 145,
    notes: null,
    offers: [],
    photoUrl: null,
    sheetUrl: null,
    missing: ["offers"],
    version: 1,
    ...wine,
  };
}
