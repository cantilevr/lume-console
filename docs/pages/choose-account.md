# Choose an account

`/accounts`, in `features/account`. Where `/` sends a person in several accounts with none
remembered, and where "All accounts" leads. No shell: a bar with lume, your email and Sign out.

## Calls

| Call | When |
|---|---|
| `GET /accounts`, `useMyAccounts` | The route's loader |
| `DELETE /identity/sessions/current`, `useSignOutAndLeave` | Sign out, on the bar: as the shell's (`shell.md`), with the same toast when it fails |

Choosing an account opens its home. With one account, `/accounts` goes to its home; with none, to `/`.
While your accounts load, after 300 ms, it's the accounts' skeleton, under the bar; if they can't,
"Couldn't reach lume" (see `errors.md`). The tab's title is "Your accounts · lume".

## States

| State | Shows | Owner | Design |
|---|---|---|---|
| Your accounts | Each account's logo, name and products, sorted by name as the API gives them, each opening its home | The page | [choose-account](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#choose-account) |
| Loading | The accounts' skeleton: a bar for the title and three rows | The page | [skeleton-accounts](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#skeleton-accounts) |

## Text

| Key | English | Portuguese |
|---|---|---|
| `yourAccounts` | Your accounts | As suas contas |
| `chooseAccount` | Choose an account | Escolha uma conta |
| `chooseAccountHint` | You're in more than one account. You can switch at any time, from the top of the menu. | Pertence a mais do que uma conta. Pode mudar de conta a qualquer momento, no topo do menu. |
| `signOut` | Sign out | Terminar sessão |
