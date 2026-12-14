# Languages

`/accounts/{accountId}/settings/languages`, in `features/account`: the languages the account's content
is written in, such as its wines' names and tasting notes, and the first of them, its main one. It's
the account's, not Cellar's, so Menu's dishes will use it too. Your own language, Console's, is yours,
in your menu (see `patterns/language.md`). It needs `account:accounts:view`; changing it needs
`account:languages:change`.

Made of `Page`, `PageHeader`, and the form, with `LanguagesField` (`ui/`'s `CheckboxOption`s and a
`RadioGroup` of `RadioOption`s) and a `ConfirmDialog`; without permission to change, a
`DescriptionList`.

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/cellar/named-only-in?language=en`, `cellar`'s `countNamedOnlyIn`, through `modules.ts`' `namedOnlyIn` | Save, when it removes a language and the account has Cellar on, with `cellar:wines:list`; before the dialog, afresh each time |
| `PUT /accounts/{accountId}/languages`, `useChangeLanguages` | Save |

- **`LanguagesField`:** a checkbox per language, Português and English, in that order, and, when both
  are ticked, "Main language", a radio group of the two. The last one ticked can't be unticked, so the
  account always has one. Ticking a second makes the first the main one, until you choose. It holds
  the request's `languages`, the main one first, so choosing the main language reorders them. Its
  boxes and radios are disabled while saving, since Radix's have no read-only. Discard and "Load the
  latest" give focus to its first box that isn't disabled. Its error is the list's, else the first
  language's, describing every box; "Main language"'s hint describes its radio group.
- It sends the languages with the main one first, and the account's version. The answer is the
  account, which replaces it in the cache; a stale version shows the form's stale alert.
- **Removing a language asks first,** on Save: "Remove English?", "Texts in English are kept, hidden.
  Adding English back shows them again.", with Remove and Cancel. The page asks through `LumeForm`'s
  `onSubmit` (see `forms.md`), when a language the account has isn't ticked; Remove saves, waiting
  in the dialog, and Cancel sends nothing and keeps what's ticked. Once saved, focus isn't moved:
  Save, which had it, is disabled with nothing left to save.
- **A published wine named only in the removed language goes back to drafts,** since buyers would see
  it with no name. The dialog counts them first, with the call above, and says so when there are any:
  "3 published wines are named only in English and go back to drafts." The count comes from
  `features/cellar` the way the home's card does, through `app/modules.ts` (see `features.md`): the
  page awaits each `namedOnlyIn.count` of the modules you have, and the dialog draws each module's
  `Sentence` under its body. While it counts, the form is held as saving (`form.hold`, see
  `forms.md`): Save shows its spinner, and the boxes and Discard are disabled, so nothing changes
  between Save and the dialog. If it can't load, the dialog says "Published wines named only in
  English go back to drafts." without the number.
- **One language** hides every language switch: Console's `TranslatedField`, on a wine, and
  lume-cellar's, for buyers.
- Settings shows it as "Languages", after Shared link.
- The tab's title is "Languages · Casa Ferreira · lume".

## States

| State | Shows | Owner |
|---|---|---|
| [One language](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages) | Its box ticked and disabled; no main language | `LanguagesField` |
| [Two languages](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-two) | Both ticked, and "Main language", the first one chosen until you choose | `LanguagesField` |
| [Removing a language](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-removing) | The dialog, on Save | The page |
| [Removing, counting](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-counting) | Save's spinner while the count loads, the boxes and Discard disabled, then the dialog | The page |
| [Removing, wines go back](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-drafted) | The dialog, with the count's sentence | The page |
| [Saving](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-saving), [saved](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-saved), [couldn't save](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-failed), [stale](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-stale) | As every form | The form pattern |
| [Without `account:languages:change`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#languages-read-only) | The languages as a value, the main one first: "Português, English" | The page |

## Text

| Key | English | Portuguese |
|---|---|---|
| `languages` | Languages | Idiomas |
| `languagesHint` | The languages your wines' names and notes are written in. With two, buyers choose. | Os idiomas em que escreve os nomes e as notas dos seus vinhos. Com dois, os compradores escolhem. |
| `mainLanguage` | Main language | Idioma principal |
| `mainLanguageHint` | Shown when a text isn't in the buyer's language, and the one buyers' carts are sent in. | Mostrado quando um texto não está no idioma do comprador, e aquele em que os carrinhos lhe são enviados. |
| `removeLanguageTitle` | Remove {{language}}? | Remover {{language}}? |
| `removeLanguageBody` | Texts in {{language}} are kept, hidden. Adding {{language}} back shows them again. | Os textos em {{language}} são guardados, escondidos. Voltar a adicionar {{language}} mostra-os de novo. |
| `remove` | Remove | Remover |
| `wineDrafted_one`, in `cellar` | {{count}} published wine is named only in {{language}} and goes back to drafts. | {{count}} vinho publicado só tem nome em {{language}} e volta a rascunho. |
| `wineDrafted_other`, in `cellar` | {{count}} published wines are named only in {{language}} and go back to drafts. | {{count}} vinhos publicados só têm nome em {{language}} e voltam a rascunho. |
| `winesDraftedUncounted`, in `cellar` | Published wines named only in {{language}} go back to drafts. | Os vinhos publicados que só têm nome em {{language}} voltam a rascunho. |
| `languages.required`, `languages.duplicate`, in `platform`, since a code with no module is looked up there (`textFor`) | Choose at least one language. | Escolha pelo menos um idioma. |

The languages' names are `platform`'s, as on the sign-in page. A language that isn't one of the two,
`language.invalid` on `languages[i]`, reads `platform`'s sentence, as every code not in `account`.

## Milestones

The whole page comes with the Languages milestone. Before it, every account has Portuguese alone.

- Shared link, before it in Settings, comes with Shared catalogue; until then, Settings lists
  Languages right after Details.
- Until Import's streams, Wines and a wine's page show a removal's effect on their next refetch.
