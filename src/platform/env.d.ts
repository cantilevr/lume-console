// eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- augmenting Vite's ImportMetaEnv merges only an interface
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENVIRONMENT?: string;
  readonly VITE_SENTRY_RELEASE: string;
}
