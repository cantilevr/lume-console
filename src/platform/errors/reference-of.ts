import type { LumeApiError } from "@cantilevr/lume-api-client";
import { causedByConsole } from "./caused-by-console";
import { isUnreachable } from "@/platform/api/failures";
import { hasSentence } from "@/platform/i18n/text-for";

export function referenceOf(error: LumeApiError) {
  return showsReference(error) ? error.traceId : null;
}

function showsReference(error: LumeApiError) {
  return isUnreachable(error) || causedByConsole(error) || !hasSentence(error.code);
}
