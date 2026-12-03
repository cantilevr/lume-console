import type { MeResponse } from "@cantilevr/lume-api-client";

export function aMe(me: Partial<MeResponse> = {}): MeResponse {
  return {
    id: crypto.randomUUID(),
    email: "ana@casaferreira.pt",
    name: "Ana Ferreira",
    language: "pt",
    ...me,
  };
}
