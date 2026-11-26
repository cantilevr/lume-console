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
    shell/                  the sidebar, the account switcher, your menu, the top bar
  platform/                 what every feature uses, and nothing about any one feature
    api/                    the client's setup, the 401 and 403 handling
    access/                 useAccess, <Can>, the route checks
    forms/                  useLumeForm, LumeForm, TextField, FormActions
    i18n/                   i18next's setup, the platform namespace, textFor
    errors/                 the error pages, FormAlert, Reference
    testing/                renderRoute and the other test helpers
  features/
    identity/               signing in, you, your language
    account/                the home, the details, the logo, choosing an account
test/                       the tests, mirroring src/ path for path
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
  identity -- "api.ts only" --> client
  account -- "api.ts only" --> client
  platform --> client
  identity --> ui
  account --> ui
  platform --> ui
```

An arrow is an import. Features import each other only through `index.ts`, and the client only from
their `api.ts`.

## A feature

```
features/account/
  index.ts                  what other features may use
  api.ts                    one hook per use case
  routes/                   its routes: what each needs, and which page it draws
  screens/                  its pages
  components/               the parts its pages are made of
  locales/
    pt.ts
    en.ts
```

- A feature uses `platform/`, and another feature only through its `index.ts`.
- A feature's routes are attached under `app/`'s layouts; `app/` holds only what wraps every page.
- A later product is a new folder, `features/cellar/`, in the same shape.
