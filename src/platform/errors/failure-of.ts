import { LumeApiError } from "@cantilevr/lume-api-client";
import { causedByConsole } from "./caused-by-console";
import type { Failure } from "./form-alert";
import { referenceOf } from "./reference-of";
import { isUnreachable } from "@/platform/api/failures";
import { textFor } from "@/platform/i18n/text-for";

type Sentences = {
  unreachable: string;
  bug: string;
  fields?: string[];
};

export function failureOf(
  error: LumeApiError,
  { unreachable, bug, fields = [] }: Sentences,
): Failure {
  if (isUnreachable(error)) return { text: unreachable, reference: referenceOf(error) };
  if (isOnFields(error, fields)) return { text: textFor(error.fields[0]), reference: null };
  if (error.fields.length > 0) return { text: bug, reference: error.traceId };
  return { text: textFor(error), reference: referenceOf(error) };
}

export function isOnFields(error: LumeApiError, names: string[]) {
  return (
    error.fields.length > 0 &&
    !causedByConsole(error) &&
    error.fields.every((refusal) => names.includes(fieldOf(refusal.field)))
  );
}

export function pathOf(field: string) {
  return field.replace(/\[(\d+)\]/g, ".$1");
}

export function fieldOf(field: string) {
  return pathOf(field).split(".")[0];
}
