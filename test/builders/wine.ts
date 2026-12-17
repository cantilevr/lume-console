import type { WineResponse } from "@cantilevr/lume-api-client";
import { http, HttpResponse } from "msw";
import type { WineStatus } from "@/features/cellar/model/wine";
import { apiUrl } from "@/platform/testing/api";

/** The API's wine, whose status is one cellar's model knows, so it's a model's wine too. */
export type BuiltWine = WineResponse & { status: WineStatus };

export function aWine(wine: Partial<BuiltWine> = {}): BuiltWine {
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

export type Counts = { published: number; drafts: number };

export function answerWineCounts(accountId: string, counts: Counts = { published: 0, drafts: 0 }) {
  return http.get(`${apiUrl}/accounts/${accountId}/cellar/wines`, ({ request }) => {
    const status = new URL(request.url).searchParams.get("status");
    const total = status === "PUBLISHED" ? counts.published : counts.drafts;
    return HttpResponse.json({ items: [], next: null, total });
  });
}
