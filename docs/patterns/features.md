# Features

How Console's code is laid out, and what may use what. It follows the API's modules.

```
src/
  app/                      puts the app together; nothing imports it
    main.tsx                starts React: Sentry, the query client, the router, i18next
    router.tsx              makes the router from the route tree, with the query client in its context
    routes/
      __root.tsx            the providers, and the page for an error nothing else caught
      _signedIn.tsx         loads you; a 401 sends you to /sign-in; sets the language
      _signedIn/accounts/$accountId.tsx   loads the account and draws the shell
    shell/                  the sidebar, the account switcher, your menu, the top bar, and its locales/
  platform/                 what every feature uses, and nothing about any one feature
    api/                    the client's setup, the 401 and 403 handling
    access/                 use-access.ts, can.tsx, the route checks
    forms/                  useLumeForm, LumeForm, TextField, FormActions
    i18n/                   i18next's setup, the platform namespace, textFor
    errors/                 the error pages, FormAlert, Reference
    testing/                renderRoute, answer and refuse
  features/
    identity/               signing in, you, your language
    account/                the home, the details, the logo, choosing an account
test/                       the tests, mirroring src/ path for path, and builders/ for their data
```


```mermaid
flowchart TB
  app["app/"]
  identity["features/identity"]
  account["features/account"]
  platform["platform/"]
  client["lume-api-client"]
  ui["lume-ui"]
  app --> identity
  app --> account
  app --> platform
  account -- "index.ts only" --> identity
  identity --> platform
  account --> platform
  identity -- "api/ only" --> client
  account -- "api/ only" --> client
  platform --> client
  identity --> ui
  account --> ui
  platform --> ui
```

An arrow is an import. Features import each other only through `index.ts`, and the client only from
their `api/`.

## A feature

```
features/account/
  index.ts                  what other features may use
  api/                      one file per use case
    use-account.ts
    use-my-accounts.ts
    use-change-account-details.ts
    use-prepare-logo-upload.ts
    use-change-logo.ts
    use-remove-logo.ts
  routes/                   its routes: what each needs, and which page it draws
  pages/
    home-page.tsx
    details-page.tsx
    choose-account-page.tsx
    no-account-page.tsx
  components/               the parts its pages are made of
    account-logo.tsx
    account-summary.tsx
    logo-field.tsx
  locales/
    pt.ts
    en.ts
```

- A feature uses `platform/`, and another feature only through its `index.ts`.
- `api/` has no `index.ts`: a page imports the hook it needs from its file.
- A feature's routes are attached under `app/`'s layouts; `app/` holds only what wraps every page.
- A later product is a new folder, `features/cellar/`, in the same shape.

## File names

Every file is named in kebab-case, as shadcn names the components it copies in; what it exports is
named as its kind is: `details-page.tsx` exports `DetailsPage`, `logo-field.tsx` exports `LogoField`,
`use-change-logo.ts` exports `useChangeLogo`. Route files follow TanStack Router's own names
(`__root.tsx`, `$accountId.tsx`), since the router reads them.

## What a page is made of

A page, a feature's component and the shell are made only of components: `lume-ui`'s, `platform/`'s
and their feature's. They hold no HTML elements and pass no `className` or `style`, so every visual
decision lives in `lume-ui`, and lint refuses anything else (see `conventions.md`).

- What a page needs and `lume-ui` doesn't have becomes a `lume-ui` component first, named for what it
  is, never a general layout box (`Box`, `Stack`, `Text`).
- A shadcn block becomes a `lume-ui` component with slots, and Console fills them: `login-01` becomes
  `SignInCard`, `sidebar-07` becomes `AppShell`.
- Foundation's pages need four beyond shadcn's own:

| In `lume-ui` | For |
|---|---|
| `Page` | A page's width, and the space between its sections |
| `PageHeader` | A title, an optional image before it, an optional line under it, and actions on the right |
| `DescriptionList`, `DescriptionItem` | A term and its value: the home's summary, read-only details |
| `LogoFrame` | An image fitted whole inside a square, with a placeholder when there's none |

## How a page is cut into parts

| Becomes its own component | Example |
|---|---|
| A part with its own states or logic | `LogoField`: none, uploading, too large, removing |
| A named section of the page, even with no logic | `AccountSummary`, on the home |
| A part used in two places | `AccountLogo`: the shell, the home, choosing an account |

| Stays inside the page | Example |
|---|---|
| Markup with no name of its own: a heading, a wrapper, a row of buttons | The details page's title and description |
| A field the form pattern already gives | `TextField name="name"` |

## Where a component lives

As close to its uses as it can; it moves only when a second use needs it to.

| Used by | Lives in | Example |
|---|---|---|
| One feature's pages | That feature's `components/` | `LogoField` |
| Other features or the shell, knowing lume's data | The feature that owns the data, exported from its `index.ts` | `AccountLogo`, owned by `account`, used by `app/shell` |
| Any app, knowing nothing of lume's data | `lume-ui` | A button, a field, a dialog |
| Every feature, as machinery | `platform/` | `FormAlert`, `Reference`, `TextField` |

There's no `shared/` or `common/` folder: every component has an owner.
