# Live updates

How a change made elsewhere, in another tab, by another owner, or by an import running on the API,
reaches the page you're on. The API's side is in `lume-api`'s `patterns/live-updates.md`.
It comes with Cellar's Import milestone; until then, pages refetch when opened and when the tab
comes back.

Each open account keeps one stream, `GET /accounts/{accountId}/stream`, through the browser's
`EventSource`. A message names what changed, never the data, and Console refetches it with the query
the page already uses.

```
event: change
data: {"module":"cellar","kind":"wine","id":"0193..."}
```

```mermaid
sequenceDiagram
  autonumber
  participant R as Account route
  participant L as platform/live
  participant API as lume-api
  participant Q as Query cache
  R->>L: open the account's stream
  L->>API: GET /accounts/[accountId]/stream, with the cookie
  API-->>L: change, cellar wine 0193...
  L->>Q: invalidate what the feature maps it to
  Q->>API: refetch only the queries a page is showing
  alt the stream drops, or ends after 30 minutes
    L->>API: the browser reconnects 3 seconds later
    L->>Q: invalidate the account's queries, since messages may have been missed
  else the API answers an error: 401, 403, 503, or a proxy's 502
    L->>L: the browser gives up on it
    L->>API: Console opens it again after 5, 10, 30, then every 60 seconds, give or take a fifth
  end
```

- **The account route opens it,** once the account has loaded, and closes it when you leave the
  account, switch account or sign out. Pages outside an account have none.
- **It needs `account:stream:open`.** Without it, Console opens no stream, and pages refresh as they
  did before: on coming back to the tab, past `staleTime`.
- **Each feature maps its messages to its queries,** in its `api/live.ts`, registered with
  `platform/live`'s `onChange(module, handler)`. `cellar`'s:

  | Message | Invalidates |
  |---|---|
  | `cellar`, `wine`, an id | That wine, every wine list, every import, the home's counts, and the suggestions |
  | `cellar`, `import`, an id | That import |

  A message for a module Console doesn't know, or a kind its feature doesn't map, is ignored.
- **Messages come in bursts:** an import that makes 200 drafts sends 200 `wine` messages at once.
  `platform/live` gathers what arrives within 250 ms and runs each handler once per distinct message,
  then invalidates each query key once, with `cancelRefetch: false`, so a refetch already running
  isn't cancelled and started again. One import is one refetch of each list on screen.
- **Invalidating refetches only what's on screen.** A query no page is using is only marked stale, and
  loads when a page next needs it. What's on screen stays until the new data arrives, so nothing
  flickers (see `data.md`, Loading).
- **After any reconnect,** Console invalidates every query of that account, since messages sent while
  the stream was down aren't replayed.
- **An error answer closes `EventSource` for good,** so `platform/live` opens a new one itself, with
  the backoff above, and resets it once a stream has stayed open a minute. A 401 on the stream doesn't
  end the session: the next ordinary call's 401 does, as `data.md` says, so one rule decides it. A 403
  doesn't show the toast either.
- **Nothing on screen says whether the stream is open.** Without it, Console works as before; a page
  catches up on the next reconnect, or when you come back to the tab.
- **A message about something you're editing** doesn't touch the form: its query refetches, and when
  the version in the cache moves past the form's, the form shows "This was changed by someone else
  since you opened it." at once, with "Load the latest" (see `forms.md`). Your own saves don't, since
  their answer gives the form its version first.

## How it's built

All in `platform/live/`:

| Piece | Does |
|---|---|
| `useAccountStream(accountId)` | Called by the account route's component: opens the stream when `account:stream:open` is held, closes it on unmount |
| `onChange(module, handler)` | A feature's mapping; the handler gets `{ kind, id }` and the query client |
| `openStream(url, handlers)` | `EventSource` with `withCredentials`, its reconnecting after an error answer, and the "after reconnect" invalidation |

The stream's address is the API's, from `VITE_API_URL`, so CSP's `connect-src` already allows it.

## Testing

`platform/live` is tested with a fake `EventSource`, installed in the test's `window`: a message
invalidates what its handler names, a reconnect invalidates the account, an error answer opens a new
one after the backoff, with fake timers. A page's test sends a message through the fake to check what
it shows next, as the wine page's "changed by someone else". The end-to-end tests check one message
arrives from the real API.
