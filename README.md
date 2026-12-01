# lume-console

Console: the web app where lume customers manage their whole operation, in React and Vite. What it does
is in `lume-backlog` (the Console document); this repo holds its code and its own docs, under `docs/`.

## Setup

- Node 24 and pnpm, as `package.json` names them.
- `@cantilevr/lume-tokens` comes from GitHub Packages: `.npmrc` names the registry, and a token with
  `read:packages` goes in your own `~/.npmrc` as `//npm.pkg.github.com/:_authToken=<token>`.
- `git config core.hooksPath .githooks` once, so commitlint checks every commit message.
- `pnpm install`, then `pnpm exec playwright install chromium webkit`: Chromium for the tests of
  `src/ui/`, both for the end-to-end tests.

| Script | Does |
|---|---|
| `pnpm dev` | Serves Console locally |
| `pnpm build` | Type checks and builds into `dist/` |
| `pnpm test` | Runs every Vitest test |
| `pnpm e2e` | Runs the end-to-end tests against `dist/`, so `pnpm build` first |
| `pnpm lint`, `pnpm typecheck`, `pnpm format:check` | The checks; `pnpm format` formats |
