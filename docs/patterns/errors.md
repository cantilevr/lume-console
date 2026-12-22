# Errors

Where each failure shows, so the same failure looks the same everywhere. Every call fails as a
`LumeApiError` (see `lume-api`'s `openapi.md`).

| Failure | Shows | Handled by |
|---|---|---|
| A field refused, before sending or by the API | Under the field, as its code's sentence | `platform/forms` |
| A refusal not tied to a field, from an action | `FormAlert`, above the form's buttons | `platform/forms` |
| `conflict.stale` | `FormAlert`, with "Load the latest" | `platform/forms` |
| An action gets no answer, or a 5xx | `FormAlert`: "Couldn't save...", keeping what was typed | `platform/forms` |
| An action's refusal only a bug in Console can cause, at the top or on a field, or on a field the form doesn't have | `FormAlert`: "Something went wrong. Try again, and if it keeps happening, send us the reference.", with the reference | `platform/forms` |
| 401, once `GET /identity/me` has answered in this tab | `/sign-in?ended`, with "Your session ended. Sign in again."; or the call's `meta: { signInHref }`, as the connect page's Allow and Cancel send you to `/sign-in?authorization=<id>` | `platform/api`, for every call but signing out, which goes to `/sign-in` itself (`shell.md`) |
| 401 when Console opens, before that | `/sign-in`, with no message | The signed-in layout |
| 403 `access.denied` or `product.off` on any call but the account's own load | The account reloads and the route checks again, with a toast | `platform/api` |
| The account's own load: 403, 404 `account.account.not_found`, or an `accountId` that isn't one | "No access to this account", without the shell | The account layout |
| The account's own load, or your accounts for its menu: no answer, or a 5xx | "This account couldn't load", without the shell, with "Try again" | The account layout |
| A list's next page, from "Load more": no answer, a 5xx, or any other 4xx | `FailureAlert` under the list, with the reference when there's one; the rows loaded and "Load more" stay | The page: Wines |
| The connect page's data, outside the shell: any 4xx it doesn't handle itself | "This page couldn't load.", "Check your connection and try again.", filling the screen, with "Try again" and the reference when there's one | `PageFailed` with `fillsScreen`, from the connect route (`pages/connect.md`) |
| A page's data in the shell: no answer, a 5xx, or any other 4xx | "This page couldn't load.", "Check your connection and try again.", in the shell, with "Try again" and the reference when there's one | `PageError`, the router's default error page, from `platform/errors`. Its "Try again" loads the route again, and lets a query that failed in the page itself, as Wines' list does when a filter changes, ask again on mounting |
| `GET /identity/me` or your accounts: no answer, or a 5xx | "Couldn't reach lume", a page of its own, with "Try again" | The signed-in layout, for you; `/` and `/accounts`, for your accounts (`UnreachableFailure`) |
| An address that isn't a page | "Page not found", a page of its own | The root route |
| A bug in Console: a page throws | In the shell: "Something went wrong on this page.", with "Reload", and sent to Sentry | `PageError` |
| A code with no sentence | "This couldn't be done." | `platform/errors` |

```mermaid
flowchart TD
  f(["A failure"]) --> kind{"What failed?"}
  kind -- "a field" --> field["Under the field"]
  kind -- "an action" --> alert["FormAlert, above the buttons"]
  kind -- "a page's data, in the shell" --> page["This page couldn't load, in the shell"]
  kind -- "the account's own load" --> acct["No access to this account, or This account couldn't load, without the shell"]
  kind -- "you or your accounts" --> lume["Couldn't reach lume"]
  kind -- "any other call" --> status{"401 or 403?"}
  status -- 401 --> signin["/sign-in, session ended"]
  status -- 403 --> reload["The account reloads, the route checks again, a toast"]
  kind -- "Console itself" --> bug["Something went wrong, with Reload, and sent to Sentry"]
```

- A toast is only for what happened elsewhere, or for a change with no form to show its failure in,
  such as your language.
- The reference, the trace id, shows only on a failure that isn't a refusal: a 5xx, a code with no
  sentence, `client.api.unexpected`, or a code only a bug in Console can cause, whose sentences ask for
  it. Its first 8 characters show, small, with a copy button that copies all of it. A failure
  with no answer has no trace id, and shows no reference.
- The client reads a 502, 503 or 504, which come from Cloudflare rather than `lume-api`, as no answer:
  `client.api.unreachable`.
- `textFor(error)`, in `platform/i18n/`, finds a code's sentence in the namespace its first segment
  names (`identity.link.invalid` in `identity`), then in `platform`'s, and fills in the code's `params`;
  a code with neither reads `noSentence`. Codes are keys as written, `account.logo.too_large`, since i18next
  runs with `keySeparator: false`.
- Sentry gets every bug in Console, `client.api.unexpected`, and the codes below that only a bug in
  Console can cause, at the top of a refusal or on one of its fields, with the trace id as a tag when there's one (`reportToSentry`, from the query
  client's errors). Never a refusal, never the API being unreachable, and never a 5xx, which `lume-api`
  reports in its own project.
- Components: shadcn's `Alert` for `FormAlert`, `Sonner` for toasts, `Empty` for the page errors.

## Pages of their own

| Page | Shows |
|---|---|
| Page not found | "Page not found", "There's no page at this address.", "Go to lume" (to `/`) |
| Couldn't reach lume | "Couldn't reach lume", "Check your connection and try again.", "Try again" |
| No access to this account | The bar outside the shell; "No access to this account", "You don't have access to this account.", "Go to your accounts" (to `/`) |
| This account couldn't load | The bar outside the shell; "This account couldn't load", "Check your connection and try again.", "Try again", the reference if there's one |
| This page couldn't load | In the shell, where the page would be |
| Something went wrong | In the shell, where the page would be |

## Text

| Key | English | Portuguese |
|---|---|---|
| `reference` | Reference | Referência |
| `copyReference` | Copy reference | Copiar referência |
| `copied` | Copied | Copiado |
| `tryAgain` | Try again | Tentar de novo |
| `reload` | Reload | Recarregar |
| `notFoundTitle` | Page not found | Página não encontrada |
| `notFoundBody` | There's no page at this address. | Não há nenhuma página neste endereço. |
| `goToLume` | Go to lume | Ir para o lume |
| `unreachableTitle` | Couldn't reach lume | Não foi possível contactar o lume |
| `checkConnection` | Check your connection and try again. | Verifique a ligação e tente de novo. |
| `accountNoAccessTitle` | No access to this account | Sem acesso a esta conta |
| `accountNoAccessBody` | You don't have access to this account. | Não tem acesso a esta conta. |
| `goToAccounts` | Go to your accounts | Ir para as suas contas |
| `accountFailedTitle` | This account couldn't load | Não foi possível carregar esta conta |
| `pageFailed` | This page couldn't load. | Não foi possível carregar esta página. |
| `pageBug` | Something went wrong on this page. | Algo correu mal nesta página. |
| `noSentence` | This couldn't be done. | Não foi possível fazer isto. |

## Every code's sentence

In `platform`'s namespace, for the codes every endpoint can give and the shared values' codes. A
feature's own codes are in its page docs.

| Code | English | Portuguese |
|---|---|---|
| `account.account.not_found` | You don't have access to this account. | Não tem acesso a esta conta. |
| `auth.required` | Your session ended. Sign in again. | A sua sessão terminou. Entre de novo. |
| `access.denied` | You can no longer do this. | Já não pode fazer isto. |
| `product.off` | This product isn't on for this account. | Este produto não está ativo nesta conta. |
| `conflict.stale` | This was changed by someone else since you opened it. | Isto foi alterado por outra pessoa desde que o abriu. |
| `command.in_progress` | This is still being saved. Wait a moment and try again. | Ainda está a ser guardado. Aguarde um momento e tente de novo. |
| `command.already_done` | This was already saved. Reload to see it. | Isto já foi guardado. Recarregue para o ver. |
| `request.invalid` | Check the fields marked. | Verifique os campos assinalados. |
| `server.error` | Something went wrong on our side. Try again, and if it keeps happening, send us the reference. | Algo correu mal do nosso lado. Tente de novo e, se continuar, envie-nos a referência. |
| `server.unavailable` | lume is restarting. Try again in a minute. | O lume está a reiniciar. Tente de novo daqui a um minuto. |
| `client.api.unreachable` | Couldn't reach lume. Check your connection and try again. | Não foi possível contactar o lume. Verifique a ligação e tente de novo. |
| `client.api.unexpected` | Something went wrong on our side. Try again, and if it keeps happening, send us the reference. | Algo correu mal do nosso lado. Tente de novo e, se continuar, envie-nos a referência. |
| `email.required` | Enter your email. | Escreva o seu email. |
| `email.too_long` | Up to {{max}} characters. | Até {{max}} caracteres. |
| `email.invalid` | Enter a valid email address. | Escreva um endereço de email válido. |
| `language.required` | Choose Português or English. | Escolha Português ou English. |
| `language.invalid` | Choose Português or English. | Escolha Português ou English. |
| `request.too_many` | Too many requests. Wait a moment and try again. | Demasiados pedidos. Aguarde um momento e tente de novo. |

`cellar.seller.not_found` and `cellar.ids.too_many` come only from the public pages' calls, which
Console never makes; their sentences, in `cellar`, are there so every code has one: "This seller
doesn't exist." / "Este vendedor não existe.", and "Up to {{max}} wines." / "Até {{max}} vinhos."

A 403 `access.denied` or `product.off` on a call other than the account's own load shows neither
sentence: it shows the toast, "You can no longer do this." (`access.md`).

Only a bug in Console can cause these, so they share one sentence and go to Sentry:
`request.malformed`, `request.field.malformed`, `request.field.unknown`,
`request.idempotency_key.missing`, `request.idempotency_key.invalid`, `request.route_unknown`,
`request.method_not_allowed`, `request.unsupported_type`, `command.id_reused`,
`command.occurred_at.invalid`, `paging.cursor.invalid`, `paging.limit.invalid` (Console sends only the
API's own cursors, and at most 200 at a time).

| Key | English | Portuguese |
|---|---|---|
| `consoleBug` | Something went wrong. Try again, and if it keeps happening, send us the reference. | Algo correu mal. Tente de novo e, se continuar, envie-nos a referência. |
