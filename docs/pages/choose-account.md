# Choose an account

`/accounts`, in `features/account`. Where `/` sends a person in several accounts with none
remembered, and where "All accounts" leads. No shell: a bar with lume, your email and Sign out.

## Calls

| Call | When |
|---|---|
| `GET /accounts`, `useMyAccounts` | The route's loader |

Choosing an account opens its home. With one account, `/accounts` goes to its home; with none, to `/`.
While your accounts load, it's Console's opening spinner; if they can't, "Couldn't reach lume" (see
`errors.md`). The tab's title is "Your accounts · lume".

## States

| State | Shows | Owner | Design |
|---|---|---|---|
| Your accounts | Each account's logo, name and products, sorted by name, each opening its home | The page | [choose-account](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#choose-account) |

## Text

| Key | English | Portuguese |
|---|---|---|
| `chooseAccount` | Choose an account | Escolha uma conta |
| `chooseAccountHint` | You're in more than one account. You can switch at any time, from the top of the menu. | Pertence a mais do que uma conta. Pode mudar de conta a qualquer momento, no topo do menu. |
| `signOut` | Sign out | Terminar sessão |
