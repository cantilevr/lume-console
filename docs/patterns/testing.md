# Testing

What each kind of test owns, so every topic is tested in one place.

A file with logic (a condition, a state, an effect) has a test, and so does every component, even one
that only lays out what it's given. Tests live in `test/`, mirroring `src/` path for path:
`src/features/account/components/logo-field.tsx` is tested by
`test/features/account/components/logo-field.test.tsx`. Files that only wire (`main.tsx`,
`router.tsx`, the route tree, `index.ts`, `messages/`) have none: what they wire is proven by the tests
of what they wire. Lint rules and other tooling aren't tested; a task that adds one describes its
check in the pull request.

`test/ui/` runs in Vitest's browser mode, in Chromium, since a height can only be measured where CSS
is laid out; every other test runs in jsdom. Its tests share `test/ui/control-height.ts`, which sets
the pointer and measures a control, and `test/ui/breakpoints.ts`, which gives the widths either side
of a lume-tokens breakpoint, so a component that switches at one is tested at the token's value.
Its project lists the app's dependencies in `optimizeDeps.include`, so Vite bundles them before the
first test rather than finding them mid-run and reloading the browser, which fails whichever test
file is loading; a dependency it warns about ("optimized dependencies changed") is added there.

A test waits up to 3 seconds for what it finds (`test/setup.ts` sets Testing Library's wait), so a
page behind the router's spinner, shown after 300 ms and held for 500, is still found on a slow
runner. A test as a whole has 10 seconds (`vitest.config.ts`), so a slow one ends on what it waited
for, not on Vitest's limit.

A test never races the clock. To see what shows while a call runs, it holds the API's answer with
`answerOnRelease` (`platform/testing/api.ts`; with no body it answers an empty 204), inside the test, and releases it once it has seen it;
that answer is released when the test ends, even when it fails. A test that checks something didn't happen checks
it once the work that would have done it has settled, never after a fixed sleep. The one exception is
the router's pending state: to show a page's pending state never came, a test holds the call it waits
on and pauses `pendingMs`, the delay after which it would have shown, before checking. A timing test
takes `pendingMs` and `pendingMinMs` rather than writing 300 and 500.

| Kind | Owns | Never tests |
|---|---|---|
| A page's test | What the page decides: which parts it shows for which permission, what its actions send, where they lead, which refusals its use cases give and where they show | Its parts' own states; `platform`'s machinery; styles, layout, wording |
| A part's test | Its own states and actions, as its page doc lists them | The page around it |
| A model's test, in `model/` | Its pure functions, called with the model: `wineTitle`, `missingText`. Its types are the type check's | The API, the pages |
| A hook's test, in `api/` | Its permission, what it changes in the cache, and what it maps: the model it gives for the API's answer | The pages |
| `platform`, file by file | `useDelayedPending` with fake timers; `useAction` with MSW; the forms, with a form of one or two fields written in the test; the route checks and the 401 and 403 handlers, called as the functions they are; `textFor`; switching language | Any feature |
| Accessibility | No `axe` violations: one check per page, in its main state, inside its test | Anything else |
| Completeness | Every code the client lists has a sentence in both languages | Whether the sentence is right |
| End to end, with Playwright | That the real pieces connect: signing in from the email's link, changing the details, changing the logo, claiming an address on Shared link and finding it after a reload, opening Wines from the sidebar, listing wines added through the API, filtering Wines by a producer picked from its suggestions, Cellar's card counting a wine added through the API, adding a wine with two formats through Add a wine, its producer picked from its suggestions, landing on its page and opening it again from Wines, adding the same wine twice through Add a wine and opening the first from the alert, opening a wine by its address and changing its price, removing a wine from its page, publishing a wine from its page and finding it published on Wines, uploading a wine's technical sheet and opening it; adding English on Languages and finding both ticked after a reload; removing English with a published wine named only in English, seeing the count in the dialog, and finding the wine a draft on Wines; making English the main language through the API and seeing Add a wine's PT and EN switch, English first; allowing an agent's request and landing on its redirect URI with a code, and cancelling one and landing there with `access_denied`, disconnecting a connected agent in Settings and its token being refused; and that the built app opens without an error | Refusals, failures, states |


```mermaid
flowchart LR
  pageT["A page's test"] --> page["pages/details-page.tsx"]
  partT["A part's test"] --> part["components/logo-field.tsx"]
  apiT["A hook's test"] --> api["api/use-change-logo.ts"]
  platT["platform, file by file"] --> plat["platform/forms, access, api, i18n"]
  e2e["End to end"] --> all["Console, the API, storage, email"]
  page -. "draws, real" .-> part
  page -. "uses" .-> api
  part -. "uses" .-> plat
```

A dotted arrow is what a file uses without its test checking it again.

## The rules

1. A page doc's states are the test lists: each state names its owner, the page, a part, or a
   pattern, and only its owner tests it.
2. A page draws its real parts; only the API is faked, with MSW: builders for what works, and a
   refusal in the test for each one it checks. A part is never mocked. Orval's generated mocks aren't
   used, since their values change on every run.
3. Field rules are tested once per form: one refused before sending, one refused by the API.
4. Each test makes its own world: its own handlers, its own signed-in person.
5. What another repo owns is never tested here: Orval's code, the client's retries and keys, `codeOf`,
   and `lume-tokens`' values. `ui/`'s own components are tested like any part, and so is shadcn's that
   Console changed: every control's height, 36px with a mouse and 44px on touch.
6. Tests are in English; only the language tests switch it.
7. A test's name is a sentence, and its body has `// given`, `// when` and `// then`.

## Test data

```
test/builders/
  identity.ts       aMe(), anAuthorization(): an agent's request, Claude's, with a metadata document; anAgent(): Claude, connected by Ana Ferreira
  account.ts        anAccount(), aPageOf(items)
  people.ts         aPerson({ me, accounts }): a Person; anOwner(account): you, and an account with every permission in it; anOwnerWithout(permissions, account): the same, without those
  wine.ts           aWine(); answerWineCounts(accountId, counts): the home card's counts, none by default
```

```ts
const owner = anOwner({ whatsapp: null, logoUrl: null })
const [account] = owner.accounts

renderRoute(`/accounts/${account.id}/settings/details`, { as: owner })
```

- A builder returns the client's own type, so a field the API adds or renames breaks it when it's
  compiled.
- Its defaults are fixed and readable: Casa Ferreira, Ana Ferreira, `+351912345678`, Cellar and Menu
  on, Portuguese alone, as the API opens an account. A test sets only what it's about.
- Ids are fresh on every call, so two accounts in one test never clash.
- `platform/testing` has `renderRoute(path, { as })`, which draws a route with the real router and
  query client, inside `StrictMode` as `main.tsx` does, signed in as the `Person` given (`{ me, accounts }`: it
  answers `GET /identity/me`, `GET /accounts` as one page, `GET /accounts/{id}` for each, and each account's home counts, `GET .../cellar/wines?limit=1&count=true`, as no wines; what a test answered before calling it wins over these), and three MSW helpers: `answer(method, path, body)`,
  `refuse(method, path, status, code, { params, errors, traceId })`, and `noAnswer(method, path)`.
  `accessibilityViolations()` runs `axe` over the page and lists what it finds. The jsdom tests start MSW in `test/setup-api.ts`, with the
  client pointed at a test address and its retries off; a call no handler answers fails the test,
  naming the call, once it ends (`failOnUnanswered`, after each test), even when the page coped with
  the call failing, as the home's card does. A test answers the calls it's about; `renderRoute`
  answers those every signed-in page makes.
  `test/setup-i18n.ts` starts i18next, and each test begins in English. `test/setup.ts` clears
  `localStorage` after each test. `test/setup-jsdom.ts` gives jsdom the `matchMedia` it lacks, which
  Sonner's toaster reads, `URL.createObjectURL`, for a picked logo's preview, the pointer capture
  and `scrollIntoView` Radix's `Select` calls, and the `ResizeObserver` Radix's `Checkbox` and
  `RadioGroup` measure with inside a form, and dismisses every toast after each test, since Sonner
  keeps them between renders. `platform/forms`' tests of a form that edits what's saved draw it in a small
  route tree written in the tests (`test/platform/forms/editing-form.tsx`), with a link elsewhere to
  leave by; a form that adds, in one of its own (`test/platform/forms/adding-form.tsx`), whose Cancel
  is that link. The fields' tests draw them in a form of `AddWineBody` written in the tests
  (`test/platform/forms/wine-form.tsx`), whose saves go to `addWine`, with the `checks` a test gives it. `platform/access`'s and `PageError`'s tests draw their page in a small route
  tree written in the tests (`test/platform/access/in-account.tsx`), which can make its loader fail.

The end-to-end tests live in `e2e/` and run in Chromium and WebKit, against the built app served by
`vite preview`, and `lume-api`'s image, with Postgres, RustFS for storage, standing in for R2 as
MinIO's images can no longer be pulled, and Mailpit, which catches the email so the test can open its
link:

- Console is the built app, served with the same `/api` proxy as in development, so the cookie works.
  It's served over https, at `https://localhost:4173`, with a self-signed certificate
  (`@vitejs/plugin-basic-ssl`, on when Playwright sets `E2E_HTTPS`), which the browsers are told to
  accept: the API's session cookie is `Secure`, and WebKit drops a `Secure` cookie over
  `http://localhost`.
- Each test seeds its owner and account with `lume-cli`'s `invite`, against that API, with a fresh
  email (`e2e/support/seed.ts`), and reads the email's sign-in link from Mailpit's API
  (`e2e/support/mailpit.ts`). The addresses and the test admin key are in `e2e/support/services.ts`.
- A test that needs wines adds them through the API once signed in, with `addWine`
  (`e2e/support/wines.ts`): a `POST` through Console's `/api` proxy, with the session's cookie and an
  `Idempotency-Key`. A test that needs one published publishes it with `publishWine(page, accountId,
  wine)`, a `PUT` of the wine's version to its `published`.
- A test that needs the account in two languages changes them through the API once signed in, with
  `changeLanguages(page, accountId, languages)` (`e2e/support/account.ts`), the main one first: it
  reads the account's version, then `PUT`s its languages, with an `Idempotency-Key`.
- A test that connects an agent registers one with `registerAgent(page)` (`e2e/support/agents.ts`),
  a `POST /oauth/register` to the API with a loopback redirect URI, opens `authorizeUrl(clientId,
  state)`, the API's `/oauth/authorize` with an S256 challenge, which sends it to the connect page,
  and stands in for the agent at its redirect URI with `answerAsTheAgent(page)`, a Playwright route,
  so the test reads the answer from the address it lands on. `authorizeUrl` gives the PKCE verifier
  with the address, so a test can exchange the code for a token, `exchangeCode(page, clientId, code,
  verifier)`, and call `/mcp` with it, `mcpStatusWith(page, token)`: an `initialize`, answering the
  status.
- A test that uploads an image uses `onePixelPng`, and one that uploads a PDF `onePagePdf` (`e2e/support/files.ts`).
- The API's sign-in links point at the test's Console address, `https://localhost:4173/sign-in`;
  RustFS accepts uploads from it.
- The API runs with `lume.web.cookie-domain` unset and `lume.web.allowed-origin` at the test's
  Console address, so the cookie works through the proxy.
- The API runs with `lume.oauth.issuer` at its published address, `http://localhost:8080`, and
  `lume.oauth.connect-url` at the test's Console's `/connect`.
- The API runs with `lume.email.sender` set to `smtp`, sending to Mailpit; its files settings point at
  RustFS; its admin key's hash is a fixed test key's, which `lume-cli` is given (see `lume-api`'s
  `docs/configuration.md`).
- The API's image is the highest version tag of `ghcr.io/cantilevr/lume-api`, which
  `e2e/api-version.sh` reads from GHCR. Versions are only published from milestones' integration
  branches, so it is the running milestone's latest. `lume-cli` is a pinned dev dependency from
  GitHub Packages. CI reads both with `PACKAGES_READ_TOKEN`, a `read:packages` token in the
  organisation's secrets; locally, it goes in `.env.local` (from `.env.local.example`, and ignored by
  git), which `pnpm e2e:up` loads when there is one, and `docker login ghcr.io` with it once. A token
  already exported under that name works too, and wins over `.env.local`.
- The services run with Docker Compose, from `e2e/compose.yaml`, locally and in CI:
  `pnpm e2e:up` picks the API's version and starts them, waiting until the API is ready;
  `pnpm e2e:down` stops them and drops their data. `pnpm e2e` only runs Playwright.
- The API shares RustFS's network (it runs with `network_mode: service:files`), so
  `https://localhost:9000` is storage both to the API and to the browser: the upload URLs the API
  signs work from the test. The API is published at `localhost:8080`, Mailpit's API at
  `localhost:8025`.
- Storage is served over https, since WebKit blocks an upload from the https Console to an http
  address as mixed content, `localhost` included. `e2e/files-tls.sh` (the `files-tls` service, run
  first) writes a self-signed certificate for `localhost` into the `tls` volume, which RustFS serves
  with (`RUSTFS_TLS_PATH`), and a PKCS12 truststore holding it, which the API's JVM is given through
  `JAVA_TOOL_OPTIONS`; the AWS CLI trusts it through `AWS_CA_BUNDLE`, and the browsers through
  Playwright's `ignoreHTTPSErrors`.
- `e2e/files-setup.sh` creates the `lume-files` bucket, a CORS rule allowing the test's Console
  address to `PUT` and `GET`, and public reads of its objects, as R2's public bucket. Postgres starts
  with `e2e/postgres-init.sql`, which creates the `lume` database, `lume_owner` and `lume_app`, and
  grants `lume_owner` `CREATE` on it, as production's grant Job does.

Two limits the tests use: a logo is at most 2 MB, 2,097,152 bytes, inclusive, as the API's `max`;
"Saved" shows for 3 seconds.
