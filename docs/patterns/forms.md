# Forms

How a form checks, saves and fails. Every form is built from `platform/forms`, so a page only names
its fields.

```tsx
const account = useAccount()
const change = useChangeAccountDetails(account.id)
const form = useLumeForm({ schema: changeAccountDetailsSchema, defaults: account, action: change })

<LumeForm form={form}>
  <TextField form={form} name="name" label={t('name')} />
  <TextField form={form} name="whatsapp" label={t('whatsapp')} description={t('whatsappHint')} />
  <FormActions form={form} />
</LumeForm>
```

- `useLumeForm` is react-hook-form with the Zod schema Orval generates for the request. `LumeForm`,
  `TextField` and `FormActions` are built from shadcn's `Field`, `Input`, `Button` and `Alert`, as
  shadcn's forms guide shows.
- Each kind of field gets its component as it's first needed: text now, the logo with the details.
- `useLumeForm`'s `action` is any `{ run, pending }`, which `useAction` answers. A form may name its
  own sentence for no answer or a 5xx, `unreachableText`, as sign-in's "Couldn't send the link. Try
  again."; otherwise it's "Couldn't save...". `form.failure` is what `FormAlert` shows, and the page
  places it.
- A 403 `access.denied` or `product.off` shows no alert: the toast says it, and the route checks
  again (`access.md`).

## Checking

- A field is checked when you first leave it, then as you type, so an error goes once it's fixed
  (react-hook-form's `onTouched`).
- The rules are the API's, from the spec, so Console writes none. The code a broken rule gives
  follows from the value type's schema (see `lume-api`'s `openapi.md`), and its sentence comes from
  the feature's text, so before sending and after, the same rule reads the same.
- A rule that depends on what's stored is the API's alone: its field error appears under the same
  field.
- Text is trimmed before it's checked, compared and sent, so a trailing space isn't a change.
- A phone number starts formatted, `+351 912 345 678`, with `libphonenumber-js`; it may be typed with
  or without spaces, which the API removes.
- `codeOf(issue)`, from the client, gives a failed check's code, so its sentence is the one the API's
  refusal would get.

## Saving

The sign-in form uses the checks and field errors below, but not Discard or "Saved"; its button is
never disabled, so sending it empty shows the required error.

```mermaid
stateDiagram-v2
  [*] --> Unchanged
  Unchanged --> Changed: you type
  Changed --> Unchanged: Discard, or typed back
  Changed --> Saving: Save, with every field passing
  Changed --> Changed: Save, with a field refused before sending
  Saving --> Saved: the answer
  Saving --> Refused: a field or a code
  Saving --> Stale: conflict.stale
  Saving --> Failed: no answer, or a 5xx
  Refused --> Changed: you fix it
  Stale --> Unchanged: Load the latest
  Failed --> Saving: Save again
  Saved --> Unchanged: after 3 seconds
```

| Moment | The form |
|---|---|
| Nothing changed | Save is disabled |
| Something changed | Save is on, and Discard appears, which puts back the values the form opened with |
| You press Save, or Enter | Only the fields you changed are sent, as a merge patch; an emptied optional field is sent as `null`. A failed check moves focus to the first field with an error |
| Saving | The fields and Save are disabled, then Save shows a spinner (see `data.md`) |
| Saved | The answer is the form's new starting point; "Saved" shows beside Save for 3 seconds; focus stays where it was |
| A refusal tied to a field | Under the field |
| A refusal not tied to a field | `FormAlert`, above the buttons, with the code's sentence |
| `conflict.stale` | `FormAlert`: "This was changed by someone else since you opened it.", with "Load the latest", which puts the latest values in the form |
| No answer, or a 5xx | `FormAlert`: "Couldn't save. Check your connection and try again.", with the reference when there's one; what you typed stays |
| The alert, afterwards | Goes as you type, or on the next Save |
| Leaving with unsaved changes | Any move to another page, switching account and signing out included, asks first: "Discard your changes?", with Discard and Keep editing (TanStack Router's `useBlocker`); closing or reloading the tab shows the browser's own warning |

| Text | English | Portuguese |
|---|---|---|
| Save | Save | Guardar |
| Discard | Discard | Descartar |
| Saved | Saved | Guardado |
| Stale | This was changed by someone else since you opened it. | Isto foi alterado por outra pessoa desde que o abriu. |
| Stale, button | Load the latest | Carregar a versão mais recente |
| Couldn't save | Couldn't save. Check your connection and try again. | Não foi possível guardar. Verifique a ligação e tente de novo. |
| Leaving, title | Discard your changes? | Descartar as alterações? |
| Leaving, text | What you changed on this page hasn't been saved yet. | O que alterou nesta página ainda não foi guardado. |
| Leaving, buttons | Discard, Keep editing | Descartar, Continuar a editar |

Design, on the details page:
[changed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-changed),
[stale](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-stale),
[couldn't save](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-failed),
[leaving](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-leave).
