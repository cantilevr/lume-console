# Languages

`/accounts/{accountId}/settings/languages`, in `features/account`: the languages the account's content
is written in, such as its wines' names and tasting notes, and the first of them, its main one. It's
the account's, not Cellar's, so Menu's dishes will use it too. Your own language, Console's, is yours,
in your menu (see `patterns/language.md`). It needs `account:accounts:view`; changing it needs
`account:languages:change`.

Made of `Page`, `PageHeader`, and the form, with `LanguagesField`.

## Calls

| Call | When |
|---|---|
| `PUT /accounts/{accountId}/languages`, `useChangeLanguages` | Save |

- **`LanguagesField`:** a checkbox per language, Português and English, in that order, and, when both
  are ticked, "Main language", a radio group of the two. The last one ticked can't be unticked, so the
  account always has one. Ticking a second makes the first the main one, until you choose.
- It sends the languages with the main one first, and the account's version. The answer is the
  account, which replaces it in the cache; a stale version shows the form's stale alert.
- **Removing a language asks first,** on Save: "Remove English?", "Texts in English are kept, hidden.
  Adding English back shows them again.", with Remove and Cancel.
- **One language** hides every language switch: Console's `TranslatedField`, on a wine, and
  lume-cellar's, for buyers.
- Settings shows it as "Languages", after Shared link.
- The tab's title is "Languages · Casa Ferreira · lume".

## States

| State | Shows | Owner |
|---|---|---|
| One language | Its box ticked and disabled; no main language | The page |
| Two languages | Both ticked, and "Main language" | The page |
| Removing a language | The dialog, on Save | The page |
| Saving, saved, couldn't save, stale | As every form | The form pattern |
| Without `account:languages:change` | The languages as a value, the main one first: "Português, English" | The page |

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
| `languages.required`, `languages.duplicate` | Choose at least one language. | Escolha pelo menos um idioma. |

The languages' names are `platform`'s, as on the sign-in page.
