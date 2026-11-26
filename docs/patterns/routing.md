# Routing

The addresses, where `/` sends you, and what each route makes sure of before it draws.

The account is in the address, as in the API's paths, so a link names its account and two tabs can
show two accounts.

| Address | Screen |
|---|---|
| `/sign-in` | Asking for a link, and where the link lands, `#token=...` |
| `/` | Draws nothing; sends you on |
| `/accounts` | Choosing an account |
| `/accounts/{accountId}` | The home |
| `/accounts/{accountId}/settings/details` | The account's details |

Later settings are added under `/accounts/{accountId}/settings/`, and each product's module under its
key, `/accounts/{accountId}/cellar/...`.

## Where `/` sends you

```mermaid
flowchart TD
  start(["/"]) --> me{"GET /identity/me"}
  me -- 401 --> signin["/sign-in"]
  me -- you --> count{"How many accounts?"}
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

- Signing in always lands on `/`. The email's link is made by the API and always opens `/sign-in`, so
  nothing carries where you were through it.
- The last account you opened is kept in `localStorage`, as a convenience only: without it, you're
  asked to choose.

## What a route makes sure of first

```mermaid
flowchart TB
  subgraph root["__root: providers, the last-resort error page"]
    signin["/sign-in: signed out only"]
    subgraph signedIn["_signedIn: loads you, a 401 goes to /sign-in, sets the language"]
      accounts["/accounts: loads your accounts"]
      subgraph account["$accountId: loads the account and your permissions, draws the shell"]
        homeRoute["/: the home"]
        details["/settings/details: needs account:accounts:view"]
      end
    end
  end
```

```
/sign-in                          signed out only; signed in, it sends you to /
/                                 sends you on
(signed in)                       loads you; a 401 sends you to /sign-in; sets the language
  /accounts                       loads your accounts
  /accounts/$accountId            loads the account, with your permissions; a 403 or 404 is "No access"
    /                             the home
    /settings/details             needs account:accounts:view
```

- Each route states what it needs, and its `beforeLoad` checks it before anything is drawn, so a
  page you can't open never shows (see `access.md`).
- A route loads its data in its loader, so its page never waits for it (see `data.md`).
