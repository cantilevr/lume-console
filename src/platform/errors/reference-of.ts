import type { LumeApiError } from "@cantilevr/lume-api-client";
import { isUnreachable } from "@/platform/api/failures";
import { hasSentence, isConsoleBug } from "@/platform/i18n/text-for";

export function referenceOf(error: LumeApiError) {
  return showsReference(error) ? error.traceId : null;
}

function showsReference(error: LumeApiError) {
  return (
    isUnreachable(error) ||
    error.code === "client.api.unexpected" ||
    isConsoleBug(error.code) ||
    !hasSentence(error.code)
  );
}
