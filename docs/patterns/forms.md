# Forms

How a form checks, saves and fails. Every form is built from `platform/forms`, so a page only names
its fields.

```tsx
const account = useAccount(accountId)
const change = useChangeAccountDetails(accountId)
const reload = useReloadAccount(accountId)
const form = useLumeForm({
  schema: changeAccountDetailsSchema,
  defaults: detailsOf(account),
  action: change,
  edits: { valuesOf: detailsOf, loadLatest: async () => detailsOf(await reload()) },
})

<LumeForm form={form}>
  <TextField form={form} name="name" label={t('name')} />
  <TextField form={form} name="whatsapp" label={t('whatsapp')} description={t('whatsappHint')} />
  <FormAlert failure={form.failure} />
  <FormActions form={form} />
</LumeForm>
```

- `useLumeForm` is react-hook-form with the Zod schema Orval generates for the request. `LumeForm`,
  `TextField` and `FormActions` are built from shadcn's `Field`, `Input`, `Button` and `Alert`, as
  shadcn's forms guide shows.
- Each kind of field gets its component as it's first needed: text, the logo with the details; with
  Cellar, `ComboboxField` (text with suggestions), `TagsField` (a list of short texts),
  `TranslatedField` (one text per account language, behind a PT and EN switch when the account has two), `NumberField` (a number typed
  with the language's decimal comma or point), `MoneyField` (a price in euros) and `FormatsField`
  (rows of formats and prices). A
  field inside a list is named by its path, `offers.2.price`, as react-hook-form's field arrays name
  them, and an API error on `offers[2].price` lands on it.
- Every field holds the request's own value, so the schema checks it as it is, and draws its label,
  its control, and under them its error, else its description (`FieldFrame`). Each shows the error at
  its own path, and read-only while saving:
  - `ComboboxField` (on `ui/`'s `Combobox`) and `TagsField` take `suggestions`, and tell their
    owner what's typed in them as it's typed (`onTyped`), and nothing once it's left, so the owner
    asks for the suggestions of what's typed alone. Once a suggestion is picked, `ComboboxField`
    tells nothing, and `TagsField` tells what stays in its input: nothing, or the duplicate it
    refused. `TagsField` leaves out the suggestions already listed, case and accents ignored. A
    suggestion picked is the value exactly as spelt: `ComboboxField` holds it, `TagsField` adds it
    as a chip, by the same rules as one typed. Anything not suggested is still taken as typed.
  - A field in a row, as a format's, may hide its label from sight (`isLabelHidden`): screen readers
    still read it, `ui/`'s `FieldLabel` `isHidden`.
  - `NumberField` (`decimals`, `invalidText`, an optional `prefix` before the input and `suffix`
    after it, as "%", which describe it too, and an optional `requiredText`, shown in place of the
    schema's sentence when it's emptied and refused) holds a
    whole number of the smallest unit, so alcohol's `decimals={1}` turns "13,5" into `135`. A comma
    or a point is the decimal separator, in either language, with no thousands separator; a leading
    "-" is a number, so the schema's own rule refuses it. It keeps the text as typed, and shows the
    value in the language in effect ("13,5", "13.5") when the value changes from outside it, as
    Discard does. Emptied, it's `null`. Text that isn't a number, or has more decimals than
    `decimals`, is held as it is, so the schema refuses it, and the field shows `invalidText` in place
    of the schema's sentence.
  - `TagsField` (on `ui/`'s `TagInput`) adds what's typed, trimmed, on Enter, a comma, or leaving the
    field; Backspace in an empty input removes the last, and each chip has its own remove button, after
    which focus goes back to the input. A pasted "Baga, Rufete, Tou" adds the first two and keeps "Tou".
    With `max` and `maxText`, its input takes no more text at `max` (read-only and `aria-disabled`,
    so focus stays in it, and Backspace still removes the last), with `maxText` in place of the
    description; texts beyond `max` in one paste are dropped. A text already listed, case and accents
    ignored, isn't added: it stays in the input, with `duplicateText` as its error until it changes or
    that chip goes. What's typed and not added goes when the chips change from outside, as Discard does. Its error is the
    list's (`grapes`), else the first item's (`grapes.2`), whose chip is marked.
  - `MoneyField` holds `Money`, `{cents, currency: 'EUR'}`, typed in euros as `NumberField` types
    a number, with two decimals, and shown with both ("12,50"), with "€" after it. Emptied, it holds
    none, and shows `requiredText`; text that isn't a price shows `invalidText`. Its error is the one
    at `<name>`, as the API names it, else at `<name>.cents`, as the schema gives a price's rule; an
    optional `alsoDescribedBy` names a hint shown elsewhere, as "VAT included." is for every price.
  - `FormatsField` (`sizes`, the presets, each a label, millilitres and units; `max`; `languages`;
    and its `text`) is react-hook-form's `useFieldArray`, drawn with `ui/`'s `RepeatedRows`: each
    row's size, a `Select` of the presets and Other, which shows two `NumberField`s for the
    millilitres and the units; its `MoneyField`; its label, a `TranslatedField`; and Remove. A row
    added holds nothing, `volumeMl`, `units`, `price` and `label` all `null`, so none of them falls
    back on the defaults of a row removed from its place, and it's no change until something is
    entered in it (see Checking). Its `Select` shows `text.choose` as its placeholder, and holds
    the row's `volumeMl` as a field of its own until a size is picked, so leaving it with its list
    closed (`aria-expanded` not `true`) is leaving a field, and a refused row's `volumeMl` or
    `units` shows one sentence under it, `text.sizeRequired`, and takes focus. Picking a size moves
    focus back to the row's size, its `Select` drawn anew once it has one. Picking a preset checks
    the row's size again when it was refused; picking Other on a row with no size resets its
    `volumeMl` and `units` to `null`, refusal and leaving included, so the millilitres and units are
    checked once left (before Save; see Checking). Its file exports `duplicateOffers`, the check of two rows alike, case and
    accents ignored as the API does (see Checking), a row with no size being alike none. It
    compares labels in the account's `languages` alone, as the API compares what's sent, so a label
    hidden in a removed language tells no two rows apart; once a row
    is refused as a duplicate,
    any change to the rows, a row added or removed included, checks it again, so the refusal goes
    as soon as they're told apart. Adding or removing a row checks nothing else (see Checking); it
    moves focus itself, so the added row's price isn't focused and left. A
    size's `Select` is disabled while saving, since Radix's has no read-only. `add-wine.md` says what
    it shows and does.
  - `TranslatedField` (`languages`, the account's, the main one first; `isMultiline` for a
    `Textarea`; an optional `placeholder`) is one control. With one language it's a plain field.
    With two, it shows the main one first, and `LanguageSwitch` (`FieldFrame`'s `aside`: beside its
    label, or after the control when the label is hidden, as a format's) shows the other's text in
    the same control. The switch is named "Language of {{field}}", each language by its name
    (Português, English), with ", has text" or ", has an error" when it's marked. It writes
    `{ [language]: text }` in the language shown, keeping the text of any other language the value
    holds, and `null` once emptied with none other. A text in a language the account no longer
    has stays in the value, hidden, and is never sent: the product's actions keep only the account's
    languages with `textsIn(texts, languages)` (Cellar's `useWineLanguages`, for a wine's name, notes
    and labels), so the API keeps it, and it shows again once the language comes back. Its error is the one at `name.<language>` of the
    language shown, else at `name`, else one in a language the account no longer has; the account's
    other language's error is marked on its switch only, so valid text never shows as invalid. Once a Save is refused, by the schema
    or the API, it shows the language of its first error, in the account's order, so the refusal
    and its focus land in that language, as `#add-wine-refused-en` draws it; typing, leaving the
    field or switching never moves it on its own.
- `useLumeForm`'s `action` is any `{ run, pending, inTurn? }`, which `useAction` answers. A form may
  name its own sentence for no answer or a 5xx, `unreachableText`, as sign-in's "Couldn't send the
  link. Try again."; otherwise it's "Couldn't save...". `form.failure` is what `FormAlert` shows, and
  the page places it.
- A form whose refusals can name another thing passes `linkFor(refusal)`: given a refusal that goes
  to `FormAlert`, its `code` and `params`, it answers the link to that thing, the app's own `Link`
  with its text, or nothing. `FormAlert` draws it after the sentence. Cellar's `linkToDuplicate`
  answers "Open it" for `cellar.wine.duplicate`.
- A form whose request replaces the whole resource, as a wine's `PUT`, passes `edits` with
  `sends: 'whole'`: it sends every field, still counting only the changed ones for Save and Discard.
- A form that edits what's saved passes `edits`: `valuesOf`, the form's values from the action's
  answer, and `loadLatest`, the latest values from the API. It then sends a patch (unless it sends
  the whole), counts changes, shows Discard and "Saved", treats `conflict.stale` as below, and asks
  before you leave (`LumeForm` draws `LeaveGuard`).
- A form that adds, as Add a wine, passes `adds: { onAdded }`. It sends every field, counts changes
  from its defaults, so Save is off until something's typed, and asks before you leave. In place of
  Discard, `FormActions` shows the page's `cancel`, a link, which the leave guard asks before
  following. Once added, it calls `onAdded(answer)`, where the page moves on with `ignoreBlocker`,
  since what was typed is still in the form.
- A form with neither, such as sign-in, sends every field and doesn't ask before you leave.
- `form.submit()` saves as Save does, and answers whether it saved, so a page can save before another
  action, as a wine's Save and publish. `form.focusFirstError()` moves focus to the first field
  showing an error, to the deepest field its path names, and resolves once it has: a dialog that held
  focus while the form saved gives it there as it closes.
- `LumeForm`'s `onSubmit`, when a page gives one, takes Save and Enter in place of `form.submit`, so
  the page can ask before saving: Languages asks "Remove English?" when a language is unticked, and
  calls `form.submit(event)` itself when there's nothing to ask; its dialog's confirm awaits
  `form.submit()`.
- `form.hold(work)` runs the page's own work before it saves, holding the form as saving until it's
  done, and answers what the work answers: Languages counts, with `namedOnlyIn`, the wines a removal
  sends back to drafts before it asks, with Save's spinner, and the fields and Discard held.
- `form.takeVersion(sent, answered)` moves the form to the version another change on the same page
  answered with, keeping what was typed, when that change was sent from the form's own version (see
  `data.md`, Versions): the details page's logo.
- An action with `inTurn`, as `useChangeWine`'s, saves in its turn: Save waits, saving, until the
  page's other changes to the same thing that are already out have answered, and sends the version
  the form holds once its turn comes, so one taken meanwhile with `takeVersion` is sent (see
  `data.md`, Versions).
- Its `defaults` carry the `version` it opened with when the request has one: `version` is never a
  field, never counts as a change, and is sent with every save.
- A 403 `access.denied` or `product.off` shows no alert: the toast says it, and the route checks
  again (`access.md`).

## Checking

- Before Save, leaving a field checks it. Save checks every field, and from then on leaving a field
  no longer does, until the form starts again: from a Save's answer, on Discard, or on Load the
  latest. A field
  showing an error is checked again as you type, so the error changes, or goes once it's fixed; a
  field with no error shows none while you type in it. React-hook-form checks on leaving and on
  Save only (`mode: "onBlur"`, `reValidateMode: "onSubmit"`), so it doesn't check a whole list when
  a row is added or removed, and `useLumeForm` checks a field showing an error again on each change.
  An error moves with its row, and the API's stays until its field changes, or the next Save.
- The rules are the API's, from the spec, so Console writes none, except one the spec can't say,
  such as two formats alike: `useLumeForm`'s `checks`, a function of the values, trimmed, gives
  refusals shaped as the API's, `{field, code, params}`, with the API's own code, and they show as
  the API's would. They run after the schema, and don't replace its refusal of the same field. A
  rule the spec could hold goes into the spec first, through a `lume-api` task. The code a broken rule gives
  follows from the value type's schema (see `lume-api`'s `openapi.md`), and its sentence comes from
  the feature's text, so before sending and after, the same rule reads the same.
- A rule that depends on what's stored is the API's alone: its field error appears under the same
  field.
- Text is trimmed before it's checked, compared and sent, so a trailing space isn't a change, inside
  lists and objects too. Inside an object a blank text is left out, so a translated text's blank
  language goes. An emptied field, or an object left with nothing, is checked and sent as `null`
  when its request accepts it, and counts as no change when it started empty.
- Lists and objects are compared by what they hold, so typing a grape and removing it is no change.
  An item of a list with nothing in it, as a format added and left empty, counts as none: it turns
  no Save on, shows no Discard and asks nothing before leaving. It's still checked, and refused, when
  other changes are saved with it; removing an item that held something is a change.
- A phone number starts formatted, `+351 912 345 678`, with `libphonenumber-js`; it may be typed with
  or without spaces, which the API removes.
- A value of another type than its schema's, as text where a union of a number and `null` is, is
  `request.field.malformed`: zod gives such an issue inside a union no path, so Console gives it that
  code without asking `codeOf`, which would answer the same.
- `codeOf(issue, schema)`, from the client, gives a failed check's code, so its sentence is the one the
  API's refusal would get. It reads fields at the top of a request, or in an object that's always sent,
  so a form never sends a nullable object.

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
| Something changed | Save is on, and, in a form that edits, Discard appears, which puts back the values the form opened with and moves focus to the first field, since Discard itself goes |
| You press Save, or Enter | In a form that edits, only the fields you changed are sent, as a merge patch, unless it sends the whole (`sends: 'whole'`), which sends every field; elsewhere, every field. An emptied optional field is sent as `null`. A failed check moves focus to the first field with an error |
| Saving | From Save until the action, and what follows it (`onDone`, `onAdded`), is done, its turn's wait included, the fields are read-only, Cancel does nothing and Save is disabled, then Save shows a spinner (see `data.md`); read-only, not disabled, so the field you pressed Enter in keeps focus |
| Added | `onAdded`: the page moves on |
| Saved | The answer is the form's new starting point, with its version; "Saved" shows beside Save for 3 seconds from the latest save (`useSavedFor`, which can also start from a save made on the page before, for what's left of its time), in a polite status region, and goes as you type, Discard or typing back included; focus stays where it was |
| A refusal tied to a field | Under the field, by its path: `grapes[2]` under the grapes, marking that chip, `name.pt` under the name, `offers[2].price` under the third format's price. Focus moves to the first, to the deepest field its path names: `offers.2.price` itself, `grapes` for `grapes[2]`. A refusal of a whole list that has no field of its own, as `offers`, shows under the list and moves no focus. It stays until its field changes, or the next Save; a whole list's stays until the next Save, adding or removing a row included, and a format refused as listed twice is checked again by Console's own rule (see `FormatsField`) |
| A refusal not tied to a field | `FormAlert`, above the buttons, with the code's sentence. A refusal that names another thing in its `params`, as `cellar.wine.duplicate` names the wine it's the same as, also links to it: the form takes a `linkFor(refusal)` from the page, which answers the link, the app's own `Link` with its text, and `FormAlert` draws it after the sentence. What's typed stays |
| A newer version arrives in the cache, from the stream | The same alert as `conflict.stale`, at once, keeping what you typed; Save stays on and would get `conflict.stale` |
| `conflict.stale` | `FormAlert`: "This was changed by someone else since you opened it.", with "Load the latest", which shows a spinner and holds Save while it loads, then puts the latest values, and their version, in the form, drops what was typed and moves focus to the first field; if they can't load, `FormAlert` says "Check your connection and try again." |
| No answer, or a 5xx | `FormAlert`: "Couldn't save. Check your connection and try again.", with the reference when there's one; what you typed stays |
| The alert, afterwards | Goes as you type, or on the next Save |
| Leaving with unsaved changes | Any move to another page, switching account and signing out included, asks first: "Discard your changes?", with Discard and Keep editing (TanStack Router's `useBlocker`, in `LeaveGuard`); closing or reloading the tab shows the browser's own warning. An action that calls the API before it moves, as signing out does, first awaits `confirmLeaving()` from `platform/forms/leaving.ts`, then navigates with `ignoreBlocker`. A session that ends goes to `/sign-in?ended` without asking |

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
| A chip's remove button, `removeTag` | Remove {{tag}} | Remover {{tag}} |
| A language's code, `languagePt`, `languageEn` | PT, EN | PT, EN |
| The language switch, `languageOf` | Language of {{field}} | Idioma de {{field}} |
| A language that holds text, `languageHasText` | {{language}}, has text | {{language}}, tem texto |
| A language with an error, `languageHasError` | {{language}}, has an error | {{language}}, tem um erro |
