# Connect an agent

`/connect?authorization=<id>`, in `features/account`: where a person allows their own AI agent to work
in one of their accounts as them (`lume-backlog` doc-46, Agents 1). The agent opens it, through
`lume-api`'s `/oauth/authorize`, in the person's browser; `/connect?error=<code>` is where the API
sends a request it can't send back to the agent. No shell: `CardPage`, as on Sign in, with the
language below it as there.

The page is in `account` because it lists your accounts and reads the last one you opened, which are
`account`'s; the authorization's hooks are `identity`'s, from its `index.ts` (see `features.md`).

## Calls

| Call | When |
|---|---|
| `GET /identity/me`, in the route's `beforeLoad` | Opening, with an `authorization`: a 401 sends you to `/sign-in?authorization=<id>`; no answer or a 5xx shows "Couldn't reach lume" |
| `GET /identity/authorizations/{id}`, `identity`'s `useAuthorization` | The route's loader: the agent's name, its client's id and kind, where it returns to, and when the request expires |
| `GET /accounts`, `useMyAccounts` | The route's loader, every page, as `routing.md` says: the accounts offered are those whose `permissions` hold `identity:agents:connect`, `account`'s `useConnectableAccounts`, through `platform/access`' `isHeld` |
| `POST /accounts/{accountId}/identity/agents`, `identity`'s `useAllowAuthorization`, with `authorization` and an `Idempotency-Key` | Allow. It answers 201 with `redirectTo` |
| `POST /identity/authorizations/{id}/denial`, `identity`'s `useDenyAuthorization` | Cancel. It answers 200 with `redirectTo` |

- **The route is outside `_signedIn`,** as `/sign-in` is, so a request the API refused shows without
  signing in. `?error=` shows Invalid at once, calling nothing; an `authorization` that's missing or
  isn't a UUID shows Gone, calling nothing, so a malformed id never sends you to sign in first
  (lume-api answers it as `not_found`, so its spec types the id as a string). Otherwise the route loads you as `_signedIn` does,
  setting the language and Sentry's user, and a 401 sends you to `/sign-in?authorization=<id>`, which
  brings you back here once signed in (see `sign-in.md`).
- **Allow and Cancel leave Console:** once either answers, the browser goes to its `redirectTo` with
  `window.location.assign`, the agent's own address, which takes it from there. The buttons stay
  busy until the browser has left. Should the browser bring the page back from its back/forward
  cache (`pageshow`, `persisted`) after an answer was sent, it shows Gone, since the request is
  answered; brought back before one, it still asks.
- **A 401 on Allow or Cancel,** once you've signed out elsewhere, sends you to
  `/sign-in?authorization=<id>`, as opening the page does, through the call's
  `meta: { signInHref }` (`data.md`), so you come back to the request once signed in.
- **The agent's name** is `clientName`, which anyone can choose, so under it the page says who
  vouches for it: for a `clientKind` of `metadata-document`, the host of `clientId`, the address of
  the document the agent publishes; for `registered`, "Unverified", since it registered itself.
  "It will return to {{host}}" always shows, from `redirectHost`, the address the agent gets its
  answer at.
- **The account:** with one account where you may connect an agent, the sentence names it. With
  more, a `Select` of them, sorted by name as the API gives them, starting on the last account you
  opened in this browser when it's among them (`lume.lastAccount`, see `routing.md`), else on the
  first. Accounts where you may not connect one aren't offered.
- A refusal of Allow or Cancel as `identity.authorization.not_found`, `expired` or `answered` shows
  Gone. No answer, a 5xx or any other refusal shows `FormAlert` above the buttons, at the end of the
  card's content, with the reference when there's one, and the buttons on again; it goes on the next
  press. Cancel on No account to connect answers, and fails, the same way, its alert above its
  button.
- The page relies on `frame-ancestors 'none'`, which Console sends for every page (`conventions.md`,
  Security headers), so no other site can frame it and trick the click.
- **The languages under the card:** on Ask and No account, where you're signed in, choosing one
  sends Change my language, as your menu does (`language.md`), and so on Gone once the API has
  refused the request, since you're loaded by then; on Invalid and on Gone from the address alone,
  which call nothing, and while loading, it's the browser's choice, as on Sign in.
- **Any other refusal while it loads,** of you, the request or your accounts (a 429 `request.too_many`,
  say), shows `platform`'s `PageFailed` filling the screen, since there's no shell for it to sit in.
- Opening any state in the card moves focus to its title; Couldn't reach lume and This page couldn't
  load are `platform`'s full-screen pages, as elsewhere.
- The tab's title is "Connect an agent · lume".

## States

| State | Shows | Owner |
|---|---|---|
| [Ask](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect) | The agent's name, and under it its document's host or "Unverified" ([unverified](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-unverified)); "{{client}} wants to work in {{account}} as you."; with several accounts, "Account", the `Select` ([several accounts](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-several)); "It can do what you can do in this account, until you disconnect it in Settings."; "It will return to {{host}}."; Allow and Cancel | The page |
| [Allowing, cancelling](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-allowing) | The button pressed shows its spinner, after `data.md`'s delay; both disabled until the browser leaves | The page |
| [Couldn't answer](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-failed) | Ask, or No account to connect, with `FormAlert` above the buttons: "Couldn't send your answer. Try again.", the reference when there's one | The page |
| [Invalid](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-invalid), at `?error=` | Its icon beside the title, "This agent's request isn't valid", "Ask your agent to connect again. If it keeps happening, the agent's maker can fix it." | The page |
| [Gone](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-gone) | Its icon beside the title, "This request has expired", "Start again from your agent." | The page |
| [No account to connect](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-no-account) | "Only an account's owner can connect an agent", "Ask an owner of the account to connect it.", and Cancel, which answers the agent as Cancel does | The page |
| Couldn't reach lume | As `errors.md` | The page |
| This page couldn't load | Any other refusal while it loads, filling the screen as Couldn't reach lume does: as `errors.md`'s "This page couldn't load", with "Try again" and the reference when there's one | The page |
| [Loading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#connect-loading) | After 300 ms, as every route's pending state (`data.md`), the card with no header and a spinner in it | The page |

```mermaid
stateDiagram-v2
  [*] --> Invalid: ?error=code
  [*] --> Gone: no authorization, or not a UUID
  [*] --> SignIn: not signed in
  SignIn --> Ask: signed in from the link
  [*] --> Ask: the authorization is pending
  [*] --> Gone: not_found, expired or answered
  [*] --> NoAccount: no account where you may connect
  Ask --> Allowing: Allow
  Ask --> Cancelling: Cancel
  NoAccount --> Cancelling: Cancel
  Allowing --> [*]: to the agent's redirectTo
  Allowing --> SignIn: 401
  Cancelling --> SignIn: 401
  Cancelling --> [*]: to the agent's redirectTo
  Allowing --> Gone: not_found, expired or answered
  Allowing --> Failed: no answer, a 5xx, another refusal
  Cancelling --> Gone: not_found, expired or answered
  Cancelling --> Failed: no answer, a 5xx, another refusal
  Failed --> Allowing: Allow again
  Failed --> Cancelling: Cancel again
  Allowing --> Gone: brought back from the back/forward cache
  Cancelling --> Gone: brought back from the back/forward cache
```

## Text

| Key | English | Portuguese |
|---|---|---|
| `connectPage` | Connect an agent | Ligar um agente |
| `connectAsk` | {{client}} wants to work in {{account}} as you. | {{client}} quer trabalhar em {{account}} em seu nome. |
| `connectUnverified` | Unverified | Não verificado |
| `connectAccount` | Account | Conta |
| `connectWhat` | It can do what you can do in this account, until you disconnect it in Settings. | Pode fazer o que você pode fazer nesta conta, até o desligar nas Definições. |
| `connectReturnsTo` | It will return to {{host}}. | Vai voltar para {{host}}. |
| `allow` | Allow | Permitir |
| `cancel` | Cancel | Cancelar |
| `connectFailed` | Couldn't send your answer. Try again. | Não foi possível enviar a sua resposta. Tente de novo. |
| `connectInvalidTitle` | This agent's request isn't valid | O pedido deste agente não é válido |
| `connectInvalidBody` | Ask your agent to connect again. If it keeps happening, the agent's maker can fix it. | Peça ao seu agente que se ligue de novo. Se continuar, quem fez o agente pode corrigi-lo. |
| `connectGoneTitle` | This request has expired | Este pedido expirou |
| `connectGoneBody` | Start again from your agent. | Comece de novo a partir do seu agente. |
| `connectNoAccountTitle` | Only an account's owner can connect an agent | Só um proprietário de uma conta pode ligar um agente |
| `connectNoAccountBody` | Ask an owner of the account to connect it. | Peça a um proprietário da conta que o ligue. |

The codes that read as Gone have a sentence of their own too, in `identity`, though the page shows
Gone instead:

| Code | English | Portuguese |
|---|---|---|
| `identity.authorization.not_found`, `identity.authorization.expired`, `identity.authorization.answered` | This request has expired. Start again from your agent. | Este pedido expirou. Comece de novo a partir do seu agente. |

`identity.oauth_client.unknown`, `identity.oauth_client.unreadable` and
`identity.oauth_client.redirect_invalid` all read as Invalid; any other `?error=` reads the same.
