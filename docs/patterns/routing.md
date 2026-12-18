# Routing

The addresses, where `/` sends you, and what each route makes sure of before it draws.

The account is in the address, as in the API's paths, so a link names its account and two tabs can
show two accounts.

| Address | Page |
|---|---|
| `/sign-in` | Asking for a link, and where the link lands, `#token=...`; with `?authorization=<id>`, coming back to the connect page |
| `/connect` | Allowing an agent: `?authorization=<id>`, or `?error=<code>` |
| `/` | Sends you on; draws only the page for a person in no account |
| `/accounts` | Choosing an account |
| `/accounts/{accountId}` | The home |
| `/accounts/{accountId}/settings/details` | The account's details |
| `/accounts/{accountId}/settings/shared-link` | The account's public address |
| `/accounts/{accountId}/settings/languages` | The account's languages |
| `/accounts/{accountId}/settings/agents` | The agents connected to the account |
| `/accounts/{accountId}/cellar/wines` | Cellar's wines, with filters in the query string |
| `/accounts/{accountId}/cellar/wines/new` | Adding a wine |
| `/accounts/{accountId}/cellar/wines/{wineId}` | A wine |
| `/accounts/{accountId}/cellar/imports/new` | Starting an import |
| `/accounts/{accountId}/cellar/imports/{importId}` | An import |
| Any other | "Page not found" (see `errors.md`) |

Later settings are added under `/accounts/{accountId}/settings/`, and each product's module under its
key. `/accounts/{accountId}/cellar` goes to its wines.

## Where `/` sends you

```mermaid
flowchart TD
  start(["/"]) --> me{"GET /identity/me"}
  me -- 401 --> signin["/sign-in"]
  me -- "no answer, or a 5xx" --> unreachable["Couldn't reach lume"]
  me -- you --> list["GET /accounts, every page"]
  list --> count{"How many accounts?"}
  count -- none --> none["The page for a person in no account"]
  count -- one --> home["Its home"]
  count -- several --> last{"Last opened here, and still yours?"}
  last -- yes --> lasthome["Its home"]
  last -- no --> choose["/accounts"]
```

| You are | Go to |
|---|---|
| Not signed in: `GET /identity/me` answers 401 | `/sign-in` |
| In one account | Its home |
| In several | The last one you opened in this browser, if you're still in it; otherwise `/accounts` |
| In none | The page for a person in no account, at `/` |

- Your accounts are read with `GET /accounts`, following `next` to the end, 200 at a time: a person
  is in a handful. They come sorted by name from the API, and Console keeps that order. `/` and
  `/accounts` load them in their own loaders, so `/accounts` shows its skeleton while they load. The
  account menu and `/accounts` use the same list.
- `/accounts` with one account goes to its home, and with none to `/`.
- Signing in lands on `/`, except when it was asked for from the connect page: then the email's link,
  made by the API, carries the agent's request, `/sign-in?authorization=<id>#token=...`, and signing
  in lands on `/connect?authorization=<id>` (see `pages/sign-in.md`). Nothing else carries where you
  were through it, and nothing is kept in storage for it.
- The last account you opened is set whenever any page of an account opens, however you got there,
  once the account has loaded. It's kept in `localStorage` as `lume.lastAccount`, per browser, as a
  convenience only (`features/account/storage/last-account.ts`), and cleared when you sign out.

## What a route makes sure of first

```mermaid
flowchart TB
  subgraph root["__root: providers, focus, page not found, the last-resort error page"]
    signin["/sign-in: signed out only"]
    connect["/connect: loads you, a 401 goes to /sign-in with the authorization"]
    subgraph signedIn["_signedIn: loads you, a 401 goes to /sign-in, sets the language"]
      start["/: loads your accounts and sends you on"]
      accounts["/accounts: loads your accounts"]
      subgraph account["$accountId: loads the account, with your permissions, and your accounts; draws the shell"]
        homeRoute["/: the home"]
        details["/settings/details: needs account:accounts:view"]
        sharedLink["/settings/shared-link: needs account:accounts:view"]
        languages["/settings/languages: needs account:accounts:view"]
        agents["/settings/agents: needs identity:agents:list"]
        subgraph cellar["/cellar: needs Cellar's module"]
          wines["/wines: needs cellar:wines:list"]
          newWine["/wines/new: needs cellar:wines:add"]
          wine["/wines/$wineId: needs cellar:wines:view"]
          newImport["/imports/new: needs cellar:imports:start"]
          anImport["/imports/$importId: needs cellar:imports:view"]
        end
      end
    end
  end
```

```
/sign-in                          signed out only; signed in, it sends you to /, or to /connect with an authorization
/connect                          ?error= or a bad authorization draws at once; else loads you, and a 401 goes to
                                  /sign-in?authorization=; loads the authorization and your accounts
(signed in)                       loads you; a 401 sends you to /sign-in; sets the language
  /                               loads your accounts and sends you on
  /accounts                       loads your accounts; their skeleton while it does
  /accounts/$accountId            loads the account, with your permissions, and your accounts; draws the shell
    /                             the home
    /settings/details             needs account:accounts:view
    /settings/shared-link         needs account:accounts:view
    /settings/languages           needs account:accounts:view
    /settings/agents              needs identity:agents:list
    /cellar                       needs Cellar's module; goes to /cellar/wines
      /wines                      needs cellar:wines:list; the filters from the query string
      /wines/new                  needs cellar:wines:add
      /wines/$wineId              needs cellar:wines:view; loads the wine
      /imports/new                needs cellar:imports:start
      /imports/$importId          needs cellar:imports:view; loads the import
```

- Each route states what it needs, and its `beforeLoad` checks it before anything is drawn, so a
  page you can't open never shows (see `access.md`).
- A route loads its data in its loader, so its page never waits for it (see `data.md`).
- What one page tells the next it opens goes in the history state, typed on `@tanstack/history`'s
  `HistoryState` by the feature that reads it, never in the address: Add a wine tells the wine's page
  when it was saved (`wineSavedAt`, see `add-wine.md`).
- A `wineId` or `importId` that isn't a UUID is refused before any call, as `accountId` is, and shows
  "Page not found".
- When the account itself can't load, the shell can't be drawn: a 403 or 404, or an `accountId` that
  isn't one, shows "No access to this account", and no answer or a 5xx "This account couldn't load",
  both without the shell (see `errors.md`). An `accountId` that isn't a UUID is refused before any
  call, with the client's `schemas.GetAccountParams`.
