import * as Sentry from "@sentry/react";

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
