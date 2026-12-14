# Add a wine

`/accounts/{accountId}/cellar/wines/new`, in `features/cellar`: a new wine, saved as a draft. It needs
`cellar:wines:add`. Once saved, the wine's own page opens, where its photo and technical sheet are
added (see `wine.md`): they're uploaded onto a wine that exists.

Made of `Page`, `PageHeader` ("Add a wine") and `WineForm`, which the wine's page uses too.

## Calls

| Call | When |
|---|---|
| `POST /accounts/{accountId}/cellar/wines`, `useAddWine` | Save |
| `GET /accounts/{accountId}/cellar/suggestions?field=&prefix=`, `useSuggestions` | Typing in the producer, region or a grape, with `cellar:wines:list`; without it, the fields take no suggestions |

- Save sends the whole form, as `AddWineRequest`. A draft may be incomplete, so nothing is required
  to save; the API refuses only what breaks a rule.
- Once saved, Console goes to `/cellar/wines/{wineId}`, replacing this page in the history, with
  "Saved" beside the photo's hint for 3 seconds, so the next step is in view: the history state says
  when it was saved (`wineSavedAt`), and `PhotoField` shows "Saved" for what's left of the 3 seconds,
  so a reload or Back and Forward later shows none. `useAddWine` puts the
  answer in the cache as that wine, and marks the lists stale.
- "Cancel" goes back to Wines, asking first when something was typed (see `forms.md`).
- The tab's title is "Add a wine · Casa Ferreira · lume".

## The form

`WineForm`, in `components/`, in this order:

| Field | Component | Sent as | Rules shown before sending |
|---|---|---|---|
| Producer | `ComboboxField`, with the suggestions | `producer`, trimmed, or `null` | Up to 120 characters |
| Name | `TranslatedField`: one input, and a PT and EN switch with two languages | `name`, `{pt, en}`, the account's languages only, a blank one left out | Up to 120 characters each |
| Region | `ComboboxField`, with the suggestions | `region` | Up to 120 characters |
| Grapes | `TagsField`, with the suggestions: Enter or a comma adds one, Backspace removes the last | `grapes`, in the order typed | Up to 10; no grape twice, case and accents ignored; each up to 120 characters |
| Vintage | `NumberField`, no decimals | `vintage`, or `null` | From 1800; text that isn't a year gets `cellar.vintage.invalid`'s sentence; a year after this one is the API's to refuse |
| Alcohol | `NumberField`, with "%" after it, one decimal: "13,5" | `alcohol`, in tenths: `135` | 0 to 25: the schema's 0 to 250 tenths, checked after converting what's typed |
| Tasting notes | `TranslatedField`, a `Textarea` | `notes`, the account's languages | Up to 2,000 characters each |
| Formats | `FormatsField` | `offers` | See below |

- **The maxima**, 10 grapes and 20 formats, are the request's, from the client: the page passes
  `WineForm` its own, `addWineMaxima` here and `changeWineMaxima` on the wine's page.
- **The account's languages** (see `languages.md`): with one, `TranslatedField` is a plain field, with
  no switch, and sends that language alone. With two, it shows one at a time, the main one first; its
  switch marks a language that holds text, and one with an error, so an error in English isn't hidden
  while Portuguese shows. A wine needs a name in either to be published; the shared link shows each
  buyer their language, else the main one. A text a wine keeps in a language the account removed isn't shown,
  and saving a change keeps it; on Add, a text in a removed language isn't sent.
- **Suggestions** come after two characters, 250 ms after typing stops, up to 10, as the seller has
  typed them before. Picking one fills it exactly, so a producer is spelt the same way on every wine.
  Typing something new is fine: it's suggested next time. Grapes already on the wine aren't
  suggested. When asking for them fails, no list shows
  and the field takes what's typed.
- **`listing.language.unused`** comes when another owner removed a language while this form was open:
  the account reloads, its translated fields drop that language, and the sentence shows under the
  field it was on, `{{language}}` being the language's name, `platform`'s.
- **Alcohol** is typed as a percentage, with a comma or a point, and sent in tenths; more than one
  decimal is refused before sending: "Up to one decimal, such as 13,5."
- **The year's limit** isn't in the spec, so a vintage after this year is refused by the API, and its
  sentence shows under the field the same way.

### Formats

`FormatsField`: one row per way the wine is sold, in the order the seller puts them, at most 20.

| Size | Sent as |
|---|---|
| 375 ml | `volumeMl` 375, `units` 1 |
| 500 ml | 500, 1 |
| 750 ml | 750, 1 |
| Magnum, 1.5 l | 1500, 1 |
| Case of 6 x 750 ml | 750, 6 |
| Case of 12 x 750 ml | 750, 12 |
| Other | The millilitres and units typed |

- Each row, as the design draws it: the size, a `Select` of the presets above and "Other"; with
  "Other", the millilitres ("ml" after) and the units ("x" before) under it; the price in euros,
  shown with both decimals, "12,50", typed with a comma or a point, sent in cents as `Money`, with
  "€" after it; an optional label, a `TranslatedField`, such as "Garrafeira", up to 80 characters
  each, with "Optional, such as Garrafeira." as its placeholder, its PT and EN switch after the
  input with two languages, since its label is hidden; and Remove. Each field's label is
  read by screen readers only; "VAT included." shows once, under "Formats and prices", since the
  shared link shows prices so, and describes each price.
- "Add a format" adds a row with no size chosen, its size showing "Choose a size", and without a
  price, and moves focus to its size: a second format is almost never a second 750 ml, so the seller
  picks it. Remove moves focus to "Add a format". At 20 rows, "Add a format" is disabled, with "Up to
  20 formats." beside it.
- A new wine starts with one 750 ml row and no price, since almost every wine has one; a row left
  without a price is refused before sending, "Enter the price.", so a seller who doesn't want it
  removes it. A row's size left without choosing one before Save, or a Save with a row that has
  none, is refused the same way, "Choose the size.", under its size.
- A row whose size and units match a preset opens on that preset, else on "Other"; picking "Other"
  keeps the row's size in the millilitres and units, to change, or starts them empty on a row with
  no size, and the row stays on "Other" until a preset is picked. The label stays the seller's.
- Checked before sending: a price above zero, the millilitres and the units, from the spec
  (`listing.offer.price_invalid`, `listing.quantity.invalid`, `listing.offer.units_invalid`); a price
  with more than two decimals, or that isn't a number, "Up to two decimals, such as 12,50."; and two
  rows alike, by size, units and label in the account's languages, case and accents ignored, as the API compares them, refused
  on the second row's label (a row with no size yet is alike none), "This format is already
  listed.", Console's own check, since the spec can't say it; the refusal goes once the rows are told apart. A refusal of an offer's field
  shows under that row's field: `offers[2].price` under the third row's price.

## States

| State | Shows | Owner |
|---|---|---|
| [Empty](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine) | Every field empty, one 750 ml format without a price; Save off until something's typed, as every form (the design draws it on) | `WineForm` |
| [Changed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-filled) | Save on, Cancel asks first | The form pattern |
| [Suggestions](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-suggestions) | The list under the field, what's typed before; the first highlighted | `ComboboxField`, `TagsField` |
| [Saving](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-saving) | The fields read-only, Save's spinner | The form pattern |
| [Couldn't save](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-failed) | `FormAlert` above the buttons, with the reference when there's one; what's typed stays | The form pattern |
| [Leaving with changes](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-leave) | "Discard your changes?" | The form pattern |
| [One language](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-one-language) | No switch: each translated field a plain field | `TranslatedField` |
| [A refusal in English](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-refused-en) | The field showing English, the refusal under it, focus in it, and the EN switch marked | `TranslatedField` |
| [A refusal on a format](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-refused-format) | Under its row's field: `offers[2].price` under the third row's price, which takes focus | `FormatsField` |
| [Another size](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-other-size) | "Other", with the millilitres and the units under it | `FormatsField` |
| [No size](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-no-size) | An added row: its size showing "Choose a size", and once its size is left without choosing one before Save, or on Save, "Choose the size." under it | `FormatsField` |
| [Too many formats](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-too-many-formats) | "Add a format" disabled at 20, with "Up to 20 formats." | `FormatsField` |
| [Too many grapes](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-too-many-grapes) | The input disabled at 10, with "Up to 10 grapes." | `TagsField` |
| [No suggestions](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#add-wine-no-suggestions) | The list closes; what's typed stays | `ComboboxField`, `TagsField` |

## Milestones

The form comes with the Catalogue milestone, when every account has Portuguese alone, so its translated
fields are plain fields. Their PT and EN switch (LUME-202), a text kept in a removed language, and
`listing.language.unused` (LUME-203) come with the Languages milestone's first slice.

## Text

| Key | English | Portuguese |
|---|---|---|
| `addWine` | Add a wine | Adicionar vinho |
| `cancel` | Cancel | Cancelar |
| `producer` | Producer | Produtor |
| `name` | Name | Nome |
| `region` | Region | Região |
| `grapes` | Grapes | Castas |
| `grapesHint` | Press Enter after each. | Prima Enter depois de cada uma. |
| `vintage` | Vintage | Colheita |
| `vintageHint` | Leave empty for a non-vintage wine. | Deixe vazio num vinho sem colheita. |
| `alcohol` | Alcohol | Álcool |
| `notes` | Tasting notes | Notas de prova |
| `formats` | Formats and prices | Formatos e preços |
| `size` | Size | Formato |
| `millilitres` | Millilitres | Mililitros |
| `units` | Units | Unidades |
| `priceEuros` | Price | Preço |
| `label` | Label | Designação |
| `labelHint` | Optional, such as Garrafeira. | Opcional, como Garrafeira. |
| `addFormat` | Add a format | Adicionar formato |
| `removeFormat` | Remove this format | Remover este formato |
| `size375` | 375 ml | 375 ml |
| `size500` | 500 ml | 500 ml |
| `size750` | 750 ml | 750 ml |
| `sizeMagnum` | Magnum, 1.5 l | Magnum, 1,5 l |
| `sizeCase6` | Case of 6 x 750 ml | Caixa de 6 x 750 ml |
| `sizeCase12` | Case of 12 x 750 ml | Caixa de 12 x 750 ml |
| `sizeOther` | Other | Outro |
| `sizeChoose` | Choose a size | Escolha um formato |
| `sizeRequired` | Choose the size. | Escolha o formato. |
| `alcoholDecimals` | Up to one decimal, such as 13,5. | Até uma casa decimal, como 13,5. |
| `priceRequired` | Enter the price. | Escreva o preço. |
| `priceHint` | VAT included. | IVA incluído. |
| `priceDecimals` | Up to two decimals, such as 12,50. | Até duas casas decimais, como 12,50. |
| `listing.language.unused` | This account no longer writes in {{language}}. | Esta conta já não escreve em {{language}}. |
| `listing.offer.duplicate` | This format is already listed. | Este formato já está na lista. |
| `cellar.producer.too_long`, `cellar.region.too_long`, `cellar.grape.too_long`, `listing.name.too_long`, `listing.label.too_long`, `listing.description.too_long` | Up to {{max}} characters. | Até {{max}} caracteres. |
| `cellar.grape.required` | Enter the grape, or remove it. | Escreva a casta, ou remova-a. |
| `cellar.grapes.duplicate` | This grape is already listed. | Esta casta já está na lista. |
| `cellar.grapes.too_many` | Up to {{max}} grapes. | Até {{max}} castas. |
| `cellar.vintage.invalid` | Enter a year from 1800 to next year. | Escreva um ano entre 1800 e o próximo. |
| `cellar.alcohol.invalid` | Enter a percentage from 0 to 25. | Escreva uma percentagem de 0 a 25. |
| `listing.offers.too_many` | Up to {{max}} formats. | Até {{max}} formatos. |
| `listing.offer.price_invalid` | Enter a price above zero. | Escreva um preço acima de zero. |
| `listing.offer.units_invalid` | Enter 1 or more. | Escreva 1 ou mais. |
| `listing.quantity.invalid` | Enter the millilitres. | Escreva os mililitros. |
| `listing.offer.not_found` | This format was removed by someone else. Load the latest. | Este formato foi removido por outra pessoa. Carregue a versão mais recente. |
