# Sign in

`/sign-in`, in `features/identity`. Asking for a link, and where the email's link lands. No shell:
`CardPage`, `ui/`'s component from shadcn's `login-01` block: a card on a plain page, with the
language below it: "Português · English", the language in effect as text and the other as a link
(`ChoiceLinks`). Choosing one changes it at once and keeps it as the sign-in page's choice (see
`language.md`), and reloads the route so the tab's title follows.

## Calls

| Call | When |
|---|---|
| `GET /identity/me`, `isSignedIn`, in the route's `beforeLoad` | Opening `/sign-in`: an answer sends you to `/`; any failure (a 401, no answer, a 5xx) draws the page |
| `POST /identity/sign-in-links`, `useRequestSignInLink`, with the client's `retry: false` | Asking for a link, and sending it again. Its `run` answers the seconds before another link can be asked: 60 once sent, or `params.retryAfter` on `identity.link.too_soon`, which isn't a failure here |
| `POST /identity/sessions`, `useSignIn` | Opened with `#token=...` |

- The token is read from the fragment by the route's `beforeLoad`, held in `identity`
  (`holdSignInToken`), and removed from the address at once by a redirect to `/sign-in` with
  `replace: true` (`history.replaceState`), before it's sent, so it never stays in the history. An
  empty `#token=`, or any other fragment, is ignored.
- While a token is held, `beforeLoad` skips the "signed in already" check. The page sends each held
  token once, even when React runs the effect twice in development, and a link opened in a tab
  already on `/sign-in` is sent too. The token is released once you're signed in,
  or once you've asked for a new link; until then, "This link no longer works" and "Couldn't sign you
  in" stay put when the language changes.
- Sign-in uses the client's usual retries. Any failure but `identity.link.invalid` shows "Couldn't
  sign you in": the API refuses a token that isn't a token's form as `identity.link.invalid`, so any
  other refusal is a bug in Console, and shows the reference when there's one.
- Opening "This link no longer works" or "Couldn't sign you in" moves focus to its title. "Try
  again" sends the same token.
- Sign-in's own 401, `identity.link.invalid`, is this page's refusal, not the "session ended" rule
  (see `errors.md`).
- Signed in already, `/sign-in` without a token sends you to `/`. Opening a link while signed in
  signs in again.
- Invites open the same page and the same flow.
- The "Send again" countdown is 60 seconds from when the link was sent, the API's minute, or the
  429's `params.retryAfter`. It's kept in the page only; after a reload, the API's 429 brings it back.
- "Use a different email" goes back to the form, with the address still in the field, and focus in it.
- Opening Check your email moves focus to its title. The countdown is announced once, politely, each
  time it starts.
- Signing in clears the cache, since it may be someone else now.
- The session-ended alert shows only at `/sign-in?ended`, until you have asked for a link.

## States

| State | Shows | Owner | Design |
|---|---|---|---|
| Ask for a link | The title, the line under it, the email field, "Email me a link" | The page | [sign-in](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in) |
| Unknown email | `identity.email.unknown` under the field | The page | [sign-in-unknown](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-unknown) |
| Session ended, at `/sign-in?ended` | An alert above the field | The page | [sign-in-ended](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-ended) |
| Check your email | Its icon beside the title, the address, "Send again" counting down, "Use a different email" | The page | [sign-in-check](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-check) |
| Check your email, after the minute | "Send again" on | The page | [sign-in-check-ready](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-check-ready) |
| `identity.link.too_soon` | Check your email, counting down from `Retry-After` | The page | As above |
| Couldn't send it again: no answer, a 5xx, or a refusal | Check your email, with an alert above the buttons: "Couldn't send the link. Try again." with the reference when there's one, or, for a refusal on the email, its sentence, as `identity.email.unknown`'s (`failureOf` with `fields`); "Send again" stays on | The page | Not designed yet |
| Signing you in | The card with no header, empty, then the spinner and "Signing you in…" after 300 ms, in a polite status region | The page | [sign-in-signing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-signing) |
| The link no longer works | Its icon beside the title, and the email form; once a link is sent, Check your email, whose "Use a different email" goes to Ask for a link | The page | [sign-in-dead](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-dead) |
| Couldn't reach the API, a 5xx, or any other refusal, while signing in | Its icon beside the title, "Try again", the reference when there's one | The page | [sign-in-failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-failed) |
| Couldn't send the link: no answer, or a 5xx | An alert above the field: "Couldn't send the link. Try again." | The page | [link-request-failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#link-request-failed) |
| A badly formed email | Under the field, before sending | The form pattern | [sign-in-invalid](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#sign-in-invalid) |

```mermaid
stateDiagram-v2
  [*] --> Ask: /sign-in
  [*] --> SigningIn: opened from the email's link
  Ask --> Check: link sent, or too_soon
  Check --> Ask: use a different email
  Check --> Check: send again, after the countdown
  Check --> Check: sending again fails, with an alert
  [*] --> Home: signed in already, to /
  SigningIn --> [*]: signed in, to /
  SigningIn --> Dead: identity.link.invalid
  SigningIn --> Failed: no answer, a 5xx, or another refusal
  Failed --> SigningIn: try again
  Dead --> Check: a new link sent
```

## Text

| Key | English | Portuguese |
|---|---|---|
| `signInPage` | Sign in | Entrar |
| `signInTitle` | Sign in to lume | Entrar no lume |
| `signInHint` | We'll email you a link to sign in, with no password. | Enviamos-lhe um link para entrar, sem palavra-passe. |
| `email` | Email | Email |
| `emailPlaceholder` | name@example.com | nome@exemplo.pt |
| `emailMe` | Email me a link | Enviar link por email |
| `identity.email.unknown` | No account uses this email. Check it, or ask whoever invited you. | Nenhuma conta usa este email. Confirme-o, ou fale com quem o convidou. |
| `sessionEnded` | Your session ended. Sign in again. | A sua sessão terminou. Entre de novo. |
| `checkTitle` | Check your email | Veja o seu email |
| `checkBody` | We sent a sign-in link to {{email}}. It works for 15 minutes. | Enviámos um link de entrada para {{email}}. Funciona durante 15 minutos. |
| `sendAgain` | Send again | Enviar de novo |
| `sendAgainIn_one`, `_other` | Send again in {{count}} second, seconds | Enviar de novo daqui a {{count}} segundo, segundos |
| `otherEmail` | Use a different email | Usar outro email |
| `signingIn` | Signing you in… | A entrar… |
| `linkRequestFailed` | Couldn't send the link. Try again. | Não foi possível enviar o link. Tente de novo. |
| `identity.link.too_soon` | Wait a minute before asking for another link. | Aguarde um minuto antes de pedir outro link. |
| `deadTitle` | This link no longer works | Este link já não funciona |
| `identity.link.invalid` | This link no longer works | Este link já não funciona |
| `deadBody` | Sign-in links work once, and only for a while. Ask for a new one. | Os links de entrada funcionam uma vez, e só durante algum tempo. Peça um novo. |
| `failedTitle` | Couldn't sign you in | Não foi possível entrar |
| `failedBody` | Check your connection and try again. | Verifique a ligação e tente de novo. |

The languages' names, and the group's label, are `platform`'s, since the names aren't translated:

| Key | English | Portuguese |
|---|---|---|
| `language` | Language | Idioma |
| `pt` | Português | Português |
| `en` | English | English |
