import { LumeApiError } from "@cantilevr/lume-api-client";

export function isUnreachable(error: unknown) {
  return error instanceof LumeApiError && (error.status === null || error.status >= 500);
}
