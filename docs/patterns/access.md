# Access

How permissions and products show on screen. The API checks everything; Console only decides what to
offer, before you click.

## Where Console learns it

`GET /accounts/{accountId}` answers with `permissions`: what you may do in that account now, spelled
out by the API and limited to the products that are on. Console reads it once per account, with the
account, and asks nothing else.

```ts
const { can, hasModule } = useAccess()
can('account:details:change')
hasModule('cellar')
```

- `useAccess` reads the account from the cache. Nothing else reads `permissions` (lint enforces it).
- `<Can action={change}>` draws its children only when the action's permission is held.
- Permissions a person or anyone holds outside any account (asking for a link, signing in, signing
  out, changing your language) are always held by the caller: `useAction` takes them, and `<Can>`
  always draws them. Only an account's permissions are checked against `permissions`.
- `Permission` is the spec's type, so a misspelt permission fails the type check.

## On screen

| Case | Shows |
|---|---|
| A module | In the sidebar and the home when its product is on and you hold at least one of its permissions (any `cellar:...`) |
| An action you can't take | Hidden, never disabled |
| A page you may see but not change | Its values, read-only, with no controls |
| A page you may not open, in an account that loaded | "No access", in the shell, where the page would be; "Go to home" opens that account's home |
| The account itself, not yours | "No access to this account", without the shell (see `errors.md`) |
| A module whose product is off | "Product off", in the shell; an owner is also told how to turn it on. Built with the first product module, Cellar |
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

Design: [no access](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#no-access),
[product off, as an owner](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#product-off-owner),
[as anyone else](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#product-off).
