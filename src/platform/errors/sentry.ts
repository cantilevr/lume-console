import { LumeApiError } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { causedByConsole } from "./caused-by-console";

export function startSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT,
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
  });
}

export function setSentryUser(id: string | null) {
  Sentry.setUser(id === null ? null : { id });
}

export function reportToSentry(error: unknown) {
  if (!(error instanceof LumeApiError) || !causedByConsole(error)) return;
  Sentry.captureException(error, { tags: { trace_id: error.traceId ?? undefined } });
}

export function reportBug(error: unknown) {
  Sentry.captureException(error);
}
