import { LumeApiError } from "@cantilevr/lume-api-client";
import type { Failure } from "./form-alert";
import { referenceOf } from "./reference-of";
import { isUnreachable } from "@/platform/api/failures";
import { textFor } from "@/platform/i18n/text-for";

type Sentences = {
  unreachable: string;
  bug: string;
};

export function failureOf(error: LumeApiError, sentences: Sentences): Failure {
  if (isUnreachable(error)) return { text: sentences.unreachable, reference: referenceOf(error) };
  if (error.fields.length > 0) return { text: sentences.bug, reference: error.traceId };
  return { text: textFor(error), reference: referenceOf(error) };
}
