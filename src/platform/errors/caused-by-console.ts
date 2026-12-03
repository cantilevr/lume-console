import type { LumeApiError } from "@cantilevr/lume-api-client";
import { isConsoleBug } from "@/platform/i18n/text-for";

export function causedByConsole({ code, fields }: LumeApiError) {
  return (
    code === "client.api.unexpected" ||
    isConsoleBug(code) ||
    fields.some((refusal) => isConsoleBug(refusal.code))
  );
}
