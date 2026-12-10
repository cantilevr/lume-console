# Access

How permissions and products show on screen. The API checks everything; Console only decides what to
offer, before you click.

## Where Console learns it

`GET /accounts/{accountId}` answers with `permissions`: what you may do in that account now, spelled
out by the API and limited to the products that are on. Console reads it once per account, with the
account, and asks nothing else.

```ts
const { can } = useAccess()
can('account:details:change')
```

- `useAccess` reads the route's account (`accountQuery`, by its `accountId`) from the cache. Nothing
  else reads `permissions` (lint enforces it). `hasModule(product)` says whether you may use a product's
  module: the account has it on and you hold its list permission, `cellar:wines:list` for Cellar.
  Each product with a module, and its list permission, is in `held.ts`; a product with none has no
  module. The shell's Products, the home's cards and the `/cellar` route read it.
- **An owner** is whoever holds `account:details:change`, which only `OWNER` holds today. Product off
  reads it; it's looked at again when the Team release adds roles.
- Permissions held outside any account are the client's `ownPermissions`, from the spec's
  `x-held-outside-accounts`, so Console keeps no list of its own.
- `<Can action={change}>` draws its children only when the action's permission is held.
- Permissions a person or anyone holds outside any account (asking for a link, signing in, signing
  out, changing your language) are always held by the caller: `useAction` takes them, and `<Can>`
  always draws them. Only an account's permissions are checked against `permissions`.
- `Permission` is the spec's type, so a misspelt permission fails the type check.

## How it's built

All in `platform/access/`:

| Piece | Does |
|---|---|
| `isHeld(permission, account)`, `isOn(product, account)`, `hasModule(product, account)`, `listPermissionOf` | In `held.ts`: held outside any account, or in the account's `permissions`; the product in the account's `products`; the product on, with its list permission held; each product with a module, and its list permission |
| `useAccess()` | `can(permission)` and `hasModule(product)` for the route's account |
| `<Can action>` | Its children, or nothing |
| `useAction({ permission, mutation, onDone })` | Runs the mutation (`run`), then `onDone`; answers `{ run, permission, pending, error }`. Only `platform/access/` calls `mutate` or `mutateAsync`, and `permission` is written in the call as `permissionOf.<x>` (lint enforces both) |
| `needs(queryClient, accountId, permission)` | A route's `beforeLoad`: reads the account and throws `NoAccess` when the permission isn't held |
| `needsModule(queryClient, accountId, product)` | A module's route's `beforeLoad`: throws `ProductOff` while the product is off, else `NoAccess` without its list permission |
| `NoAccessPage` | "No access", naming the account, with "Go to home" |
| `ProductOffPage` | "Product off", naming the product and the account, and to an owner how to turn it on, with "Go to home" |

The router's `defaultErrorComponent`, `platform/errors/page-error.tsx`, shows `NoAccessPage` for
`NoAccess`, and `ProductOffPage` for `ProductOff`, inside the shell, where the page would be; other
failures are in `errors.md`.

```mermaid
sequenceDiagram
  participant P as A page
  participant Q as Query client
  participant A as lume-api
  participant R as Router
  P->>A: an action or a read
  A-->>Q: 403 access.denied or product.off
  Q->>A: every account it holds, again
  A-->>Q: the account, with its permissions now
  Q->>R: invalidate: each route's loader and needs run again
  Q->>P: the toast, once however many 403s came
  Note over P: the page read-only, "No access", or, if the account now refuses you, "No access to this account"
```

- `platform/api/access-changed.ts` handles it, called from the query client's `onError` with the
  router's `accessChanged` (`app/router.tsx`), as the 401 is with `endSession`.
- A 403 on the account's own load is the account route's, not this handler's. The account's queries
  carry `meta: { isAccount: true }`, which is how the handler finds them.
- The route checks again only when an account answered differently, or now refuses you. Otherwise a
  loader whose call keeps answering 403 would load again forever.
- A form shows no alert for these two codes: the toast says it.
- The toast is Sonner's plain `toast()`, bottom-right, with the fixed id `access-changed`, so several
  403s together show one.

## On screen

| Case | Shows |
|---|---|
| A module | In the sidebar and the home when `hasModule`: its product is on and you hold its list permission, `cellar:wines:list` |
| An action you can't take | Hidden, never disabled |
| A page you may see but not change | Its values, read-only, with no controls |
| A page you may not open, in an account that loaded | "No access", in the shell, where the page would be; "Go to home" opens that account's home |
| The account itself, not yours | "No access to this account", without the shell (see `errors.md`) |
| A module whose product is off | "Product off", in the shell; an owner is also told how to turn it on. Every Cellar page shows it while Cellar is off; with Cellar on but without `cellar:wines:list`, it shows "No access" |
| Your access changing while you're in | The API's next answer is 403 `access.denied` or `product.off`: the account reloads, with its permissions, and the route checks again; a toast says "You can no longer do this." |

A page never explains roles; it shows less.

## The pages

| Page | English | Portuguese |
|---|---|---|
| No access, title | No access | Sem acesso |
| No access, text | You don't have access to this page. Ask an owner of {{account}} for access. | Não tem acesso a esta página. Peça acesso a um proprietário de {{account}}. |
| Product off, title | {{product}} isn't on | {{product}} não está ativo |
| Product off, text | {{product}} isn't on for {{account}}. | {{product}} não está ativo em {{account}}. |
| Product off, to an owner | Contact lume to turn it on. | Contacte o lume para o ativar. |
| Both, button | Go to home | Ir para o início |
| The toast | You can no longer do this. | Já não pode fazer isto. |

Design: [product off, as an owner](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#product-off-owner),
[as anyone else](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#product-off).
