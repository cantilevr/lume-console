# Errors

Where each failure shows, so the same failure looks the same everywhere. Every call fails as a
`LumeApiError` (see `lume-api`'s `openapi.md`).

| Failure | Shows | Handled by |
|---|---|---|
| A field refused, before sending or by the API | Under the field, as its code's sentence | `platform/forms` |
| A refusal not tied to a field, from an action | `FormAlert`, above the form's buttons | `platform/forms` |
| `conflict.stale` | `FormAlert`, with "Load the latest" | `platform/forms` |
| 401, on a call made while signed in | `/sign-in`, with "Your session ended. Sign in again." | `platform/api`, for every call |
| 403 `access.denied` or `product.off` | The account reloads and the route checks again, with a toast | `platform/api` |
| A page's data can't load: no answer, or a 5xx | In the shell, where the page would be: "This page couldn't load.", with "Try again" | The route's error page, from `platform/errors` |
| An action can't reach the API, or gets a 5xx | `FormAlert`: "Couldn't save...", keeping what was typed | `platform/forms` |
| A bug in Console: a screen throws | In the shell: "Something went wrong on this page.", with "Reload" | The route's error boundary |
| A code with no sentence | "This couldn't be done.", with the code | `platform/errors` |

```mermaid
flowchart TD
  f(["A failure"]) --> kind{"What failed?"}
  kind -- "a field" --> field["Under the field"]
  kind -- "an action" --> code{"Which answer?"}
  code -- "a refusal, conflict.stale, no answer, a 5xx" --> alert["FormAlert, above the buttons"]
  kind -- "a page's data" --> page["The error page, in the shell, with Try again"]
  kind -- "any call" --> status{"401 or 403?"}
  status -- 401 --> signin["/sign-in, session ended"]
  status -- 403 --> reload["The account reloads, the route checks again, a toast"]
  kind -- "Console itself" --> bug["Something went wrong, with Reload, and sent to Sentry"]
```

- A toast is only for what happened elsewhere. What follows from what you just did shows where you
  did it.
- Every failure from the API shows its reference, the trace id, small, with a copy button, so an owner
  can quote it and it can be found in Grafana.
- `textFor(error)` finds a code's sentence in the feature's namespace, then in `platform`'s, and
  fills in the code's `params`.
- Sentry gets every bug in Console, and every 5xx with its trace id as a tag. Never a refusal or any
  4xx, and never the API being unreachable.
- Components: shadcn's `Alert` for `FormAlert`, `Sonner` for toasts, `Empty` for the page errors.

| Text | English | Portuguese |
|---|---|---|
| Reference | Reference | Referência |
| Page couldn't load | This page couldn't load. | Não foi possível carregar esta página. |
| Try again | Try again | Tentar de novo |
| Something went wrong | Something went wrong on this page. | Algo correu mal nesta página. |
| Reload | Reload | Recarregar |
| No sentence | This couldn't be done. | Não foi possível fazer isto. |
