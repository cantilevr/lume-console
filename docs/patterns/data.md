# Data

Where state lives, how the API is called, and what keeps the pages current. There is no global
store.

| State | Lives in |
|---|---|
| What the API knows: you, your accounts, the account with your permissions, Cellar's wines and imports | TanStack Query's cache |
| Where you are: the account, the page | The address, through TanStack Router |
| What you're typing | The form, until you save (see `forms.md`) |
| Browser conveniences: the last account you opened, the language for the sign-in page | `localStorage`, through the owning feature's `storage/` or `platform/i18n` |
| A sign-in link's token, from the address until you're signed in or ask for a new link | `identity`'s `api/use-sign-in.ts`, in memory |
| Whether the sidebar is open | shadcn's sidebar cookie |

## One hook per use case

Every call to the API goes through a hook in its feature's `api/`, one file per use case, named
after it: `api/use-change-account-details.ts` holds `useChangeAccountDetails`.

```ts
export function useChangeAccountDetails(accountId: AccountId) {
  const queryClient = useQueryClient()
  return useAction({
    permission: permissionOf.changeAccountDetails,
    mutation: useChangeAccountDetailsMutation(),
    onDone: (account) => {
      queryClient.setQueryData(getAccountQueryKey(accountId), account)
      queryClient.invalidateQueries({ queryKey: getListMyAccountsQueryKey() })
    },
  })
}
```

- An action's hook goes through `useAction`, and answers `{ run, permission, pending, error }`, the
  shape `<Can>` and `useLumeForm` take.
- A query's hook reads with `useSuspenseQuery`, through `queryOptions` built from Orval's query key
  and function (Orval's own query options allow `skipToken`, which `useSuspenseQuery` refuses): `useMe()`,
  `useAccount()`, `useMyAccounts()`. The route has already loaded it, so it's never `undefined`.
- The exception is a home card's figures, `useWineCounts()`: its failure shows in the card, not as the
  page's error, so the route loads it with `queryClient.query`, dropping its failure so it never
  throws, and the card reads it with `useQuery`, `retryOnMount` off: loaded while it has counts, even
  if reloading them fails; failed once it has failed with none, even while it loads again; loading
  only before its first answer.
- Wines' list, `useWines()`, is the other: its filters change without a page change, so it reads with
  `useInfiniteQuery`, keeping the list shown (`keepPreviousData`) while a changed filter's list loads,
  and throwing to the page's error only when it fails with no list for those filters. The route loads
  the list it opens on, waiting for it when it was marked stale, and not again while you stay. The suggestions, `useSuggestions()`, read with `useQuery` and never throw.
- What Languages counts before a removal, `namedOnlyIn`'s `count` (Cellar's `countNamedOnlyIn`), is
  read only on Save, by the page, with `queryClient.query` and `staleTime: 0`, so each Save counts
  afresh; the page turns its failure into `null` (see `features.md`).
- A component reads server data through its hook: never through the generated functions, never
  copied into its own state, never passed down as a prop only to be passed on. A form takes its
  starting values from the hook, then owns what's typed.
- Outside React, the route that loads you sets Sentry's user (your id only) and i18next's language.

Opening a page of an account:

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant R as Router
  participant Q as Query cache
  participant API as lume-api
  P->>R: opens /accounts/{id}/settings/details
  R->>Q: you, from the cache or the API
  Q->>API: GET /identity/me, if not cached
  alt 401
    R-->>P: /sign-in
  end
  R->>Q: the account, from the cache or the API
  Q->>API: GET /accounts/{id}, if not cached
  alt 403 or 404
    R-->>P: "No access to this account", without the shell
  end
  R->>R: the page needs account:accounts:view: held?
  alt not held
    R-->>P: "No access", in the shell
  end
  R-->>P: the page, editable if account:details:change is held
```

An action, from the click to the pages:

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant S as Page
  participant A as useAction
  participant API as lume-api
  participant Q as Query cache
  P->>S: Save
  S->>A: run(the changes)
  A->>API: PATCH /accounts/{id}, with an Idempotency-Key
  alt refused, or no answer
    API-->>A: LumeApiError
    A-->>S: error, shown where it belongs (see errors.md)
  end
  API-->>A: the account, with its new version
  A->>Q: the account replaced, and what shows it elsewhere marked stale
  Q-->>S: every page using it redraws
```

Your access changing while you're in:

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant C as Console
  participant Q as Query cache
  participant API as lume-api
  Note over API: an owner removes your role, or lume turns a product off
  P->>C: saves the details
  C->>API: PATCH /accounts/{id}
  API-->>C: 403 access.denied
  C->>Q: every account in the cache, again
  Q->>API: GET /accounts/{id}
  API-->>Q: the account, with fewer permissions
  C->>C: the route checks again
  C-->>P: the page read-only, or "No access", with the toast
```

## What changes the cache

| Event | Then |
|---|---|
| An action succeeds | Its hook puts the answer in the cache, and marks stale what shows it elsewhere |
| You change language | Your language changes in the cache at once, since the routes run again and set the language from it; the answer then replaces you, or a failure puts your old language back |
| Any call but the account's own load gets 403 `access.denied` or `product.off` | Every account in the cache reloads at once; if any answers differently, the route checks again. The toast shows either way (`access.md`) |
| Any call but signing out gets 401 `auth.required`, once `GET /identity/me` has answered in this tab | The cache is cleared, Sentry's user with it, and you're sent to `/sign-in?ended`, or to the call's own `meta: { signInHref }` when it names one, as the connect page's Allow and Cancel do. You stay in the cache for as long as the tab is open (`gcTime: Infinity`), so "has answered" holds however long you stay on a page |
| You sign in | The cache is cleared, since it may be someone else now |
| You come back to the tab | You and the account reload, if older than 30 seconds; what's on screen too, except a wine its page has just removed, while it goes to Wines (`wine.md`) |
| A message on the account's stream | What its feature maps it to is invalidated, and refetched if a page shows it (see `live.md`) |
| The account's stream reconnects | Every query of that account is invalidated |
| You sign out | The cache is cleared |

| Setting | Value |
|---|---|
| `staleTime` | 30 seconds |
| `refetchOnWindowFocus` | On, past `staleTime` |
| `retry` | Off: the client retries already, on no answer, a 502, 503 or 504, and a command still in progress, never on a 429. A call that must see a failure at once passes `retry: false` to the client |
| `gcTime` | TanStack Query's default |

## Loading

A loading indicator appears only after 300 ms, and once shown stays at least 500 ms.

| Moment | Shows |
|---|---|
| Console opening | A blank page, then a centred spinner, until you and your account are known |
| Moving to another page | The page you're on stays; then the next page's skeleton, in the shell |
| Changing a list's filters, which are in the address | The page stays, its filters keeping the focus; the list stays, then its table's skeleton (Wines) |
| Loading a list's next page | "Load more" is disabled at once, then shows its spinner; the rows loaded stay |
| Data already on screen reloading | Nothing changes until it arrives |
| An action running | Its button is disabled at once, then shows a spinner: `Button`'s `isPending` and `showsSpinner` |
| A logo or a wine's photo uploading | The exception, as designed: the picked picture shows at once, dimmed, with its spinner, since the picture itself is the change being made (`details.md`, `wine.md`) |
| A wine's technical sheet uploading | The same exception: the sheet's row shows its spinner and "Uploading" at once, in place of its buttons (`wine.md`) |

A page's skeleton is its route's `pendingComponent`, so it shows only while that page loads something of
its own: the home's shows while it loads its cards' figures, as Cellar's counts. Switching accounts
waits on the account's route, which shows the spinner first.

Pages and the first load use TanStack Router's `pendingMs: 300` and `pendingMinMs: 500`, set as the
router's defaults: Console opening is `_signedIn`'s `pendingComponent`, `PageSpinner`. Buttons use
`useDelayedPending` from `platform/loading/`, with the same numbers, which it exports for the router.

## Versions

- A form keeps the values and the version it opened with. A reload in the background changes the
  cache, not the form, so a save after someone else's change gets `conflict.stale` instead of
  overwriting it.
- A change's answer replaces the cache with the next version, and a form whose own page made that
  change takes its version too: changing the logo with unsaved edits in the form doesn't conflict with
  them. The form takes it with `form.takeVersion(sent, answered)`, only when the change was sent from
  the version the form holds; a change sent from a newer version, one a background reload brought in,
  leaves the form's own, so its Save still gets `conflict.stale` rather than overwriting someone else's
  change.
- A part that changes what it shows at once, as `LogoField`, sends the version in the cache: the
  account it's showing.
- A wine's changes go one at a time: Save, Publish, Unpublish, and the photo's and the sheet's change and removal
  each run in their turn on the wine (`inTurn` from `platform/api/`, keyed by the wine's query key).
  One started while another is out waits until it has answered, the form has taken its version and
  the lists have reloaded, then reads the version: nothing on the page conflicts with what the page
  itself just sent. The photo's or sheet's turn is only its last request, after the file is in storage.
- `conflict.stale` shows the form's alert (see `forms.md`). So does a stream message that brings a
  newer version than the form's, at once (see `live.md`).
- A list with "Load more" is a TanStack Query infinite query; invalidating it refetches its pages
  from the first, so a page never shows a wine twice.
- Nothing changes on screen before the API answers, except your language.
