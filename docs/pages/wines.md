# Wines

`/accounts/{accountId}/cellar/wines`, in `features/cellar`: the seller's catalogue, drafts and
published wines together. It needs `cellar:wines:list`. It's where Cellar's module opens.

Made of `Page`, `PageHeader` (the title, the shared link under it, "Add a wine" and, from the Import
milestone, "Import" on the right), `WineFilters`, `WineTable` and "Load more".

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/cellar/wines?limit=50&count=true`, with the filters, `useWines` | Opening, and each filter change |
| The same, with `after=` and `count=false`, `useWines`' next page | "Load more" |
| `GET /accounts/{accountId}/cellar/suggestions?field=&prefix=`, `useSuggestions` | Typing in the producer, region or grape filter |

- The filters are in the address, `?status=DRAFT&producer=...&region=...&grape=...`, so a filtered
  list can be linked to and survives a reload. A status the address holds that isn't one of the
  statuses is ignored, and so is a producer, region or grape that's blank or not text; the others are
  trimmed.
- **A list marked stale loads again on opening:** once an action elsewhere marks the wine lists stale,
  as adding a wine does, opening Wines loads its list again, showing the skeleton after `data.md`'s
  delay, never the list cached before the change. A list not marked stale opens from the cache.
- **Changing a filter isn't a page change:** the route's loader reads the filters only on opening, so
  the header and the filters stay, keeping the focus, and only the list waits: it stays, then the
  table's skeleton after `data.md`'s delay, until the filtered list arrives. A filter changed while
  another's list loads keeps both. When the filtered list fails, the page shows "This page couldn't
  load." (`errors.md`), whose "Try again" asks for it again.
- **A filter matches an exact value,** case and accents ignored, as the API does: picking a suggestion
  sends it as spelt; a value typed and not picked is sent as typed, trimmed, on Enter or on leaving
  the field, and matches only wines with exactly that value. Typing alone changes nothing.
- **The suggestions** come as on Add a wine: after two characters, 250 ms after typing stops, up to 10,
  the first highlighted; with none, no list shows. While the next answer comes, the list keeps only the
  suggestions still starting with what's typed, case and accents ignored, so Enter never picks one
  that no longer fits. A filter set from the address shows its value and asks for none until it's
  typed in. When asking for them fails, no list shows and the filter takes what's typed.
- **Emptying a filter** and pressing Enter or leaving it removes it, and the list widens again.
- The list has one order, the API's: producer, region, vintage, empty values last. Pages are 50 wines,
  joined into one table by TanStack Query's infinite query; the count comes with the first.
- Each row opens the wine's page. Its name is in your language when the account has it and the wine
  is named in it, else in the account's main one, never in a language the account removed; a wine
  with no name in either shows "No name" muted.
- The price shown is the cheapest format's, by its price, with its size: "12,50 € · 750 ml", in
  litres from a litre, "1,5 l", and with its units when there's more than one, "60,00 € · 6 × 750
  ml". A wine with no formats yet shows nothing there.
- "128 wines" above the table counts every wine the filters match, not only the pages loaded.
- "No wines yet" shows only with no filter set; with one, a list matching nothing is "No wines
  match", whose "Clear filters" goes back to every wine. The filters show in both, not in "No wines
  yet".
- A wine with no vintage shows "NV", the trade's own mark for non-vintage.
- The shared link shows under the title once the account has an address: `cellar.lumeserve.com/quinta-x`,
  muted, with Copy and Open (a new tab) as icon buttons after it (`CopyableLink`); Copy is named
  "Copied" for 2 seconds. Without one, the line says "Set the shared link to show your
  published wines.", linking to `settings/shared-link`, or, without `account:address:claim`, "No
  shared link yet."
- **Without a WhatsApp contact,** buyers can't ask about a wine or send a cart, so the page shows a
  `NoticeAlert` under the header, above the filters and the table: "Buyers can't contact you or
  send you a cart until you add your WhatsApp.", with "Add WhatsApp", to `settings/details`, or,
  without `account:details:change`, without the button. It goes once the account has one.
- The tab's title is "Wines · Casa Ferreira · lume". While it loads it shows its skeleton,
  `WinesSkeleton`: the header with a bar for its line, the filters and five rows.

## States

| State | Shows | Owner |
|---|---|---|
| [Wines](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines) | The table, "128 wines" above it | The page |
| [More to load](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-more) | "Load more" under the table | The page |
| [Loading more](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-loading-more) | "Load more"'s spinner, after `data.md`'s delay | The page |
| [No wines yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-none) | `PageMessage`: "No wines yet", "Add your first wine, or import them from a price list.", with "Add a wine" (and "Import", from the Import milestone) | The page |
| [No wines match](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-no-match) | `PageMessage`: "No wines match these filters.", with "Clear filters" | The page |
| [A draft](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines) | Its row's `Badge` "Draft", outline | `WineTable` |
| [Published](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines) | Its row's `Badge` "Published" | `WineTable` |
| [No photo](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines) | A bottle icon on a muted square, in the thumbnail's place | `WineThumbnail` |
| [Without `cellar:wines:add`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-read-only) | No "Add a wine"; "Import" stays with `cellar:imports:start` | The page |
| [No shared link yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-no-address) | Under the title, "Set the shared link to show your published wines.", linking to Shared link; without `account:address:claim`, "No shared link yet." | `SharedLinkLine` |
| [No WhatsApp](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-no-whatsapp) | The notice under the header, above the filters and the table | The page |
| [Couldn't load more](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wines-load-more-failed) | `FailureAlert` under the table: "Couldn't load more wines. Try again.", with the reference; "Load more" stays | The page |

## Milestones

| Milestone | Brings here |
|---|---|
| Catalogue | The page, the table, the filters, "Add a wine" |
| Shared catalogue | The shared link line, and the WhatsApp notice, as `noWhatsappContact` |
| Cart | The notice's words name the cart: `noWhatsapp` |
| Import | "Import", in the header and in "No wines yet", whose text becomes `noWinesBody` (before, `noWinesBodyEarly`); live updates: the list refreshes on a stream message (`live.md`) |

## Parts

| Part | Holds |
|---|---|
| `WineFilters` | A `FilterBar`: status as a `ToggleGroup` (All, Drafts, Published), and producer, region and grape as `Combobox`es fed by the suggestions, each named and with a placeholder by its label; "Clear filters", a ghost button with an X, while any is set, clearing them all. Its skeleton, `WineFiltersSkeleton`, is `FilterBarSkeleton` with three fields |
| `WineTable` | A `DataTable` row per wine: `WineThumbnail`, the name, producer, region, vintage, the status and the price; each row links to the wine's page |
| `WineThumbnail` | The photo fitted in a 40px square, or the bottle icon; also on the wine's page header, at 64px |
| `SharedLinkLine` | The account's address (`account`'s `useAccount`) as a `CopyableLink`, or the line asking for one, a `TextLink` to Shared link, or, without `account:address:claim`, "No shared link yet." as text; also on the home's Cellar card |

## Text

| Key | English | Portuguese |
|---|---|---|
| `wines` | Wines | Vinhos |
| `addWine` | Add a wine | Adicionar vinho |
| `import` | Import | Importar |
| `wineCount_one` | {{count}} wine | {{count}} vinho |
| `wineCount_other` | {{count}} wines | {{count}} vinhos |
| `all` | All | Todos |
| `drafts` | Drafts | Rascunhos |
| `published` | Published | Publicados |
| `draft` | Draft | Rascunho |
| `publishedOne` | Published | Publicado |
| `producer` | Producer | Produtor |
| `region` | Region | Região |
| `grape` | Grape | Casta |
| `vintage` | Vintage | Colheita |
| `name` | Name | Nome |
| `price` | Price | Preço |
| `status` | Status | Estado |
| `noVintage` | NV | NV |
| `noName` | No name | Sem nome |
| `clearFilters` | Clear filters | Limpar filtros |
| `loadMore` | Load more | Carregar mais |
| `noWinesTitle` | No wines yet | Ainda sem vinhos |
| `noWinesBody` | Add your first wine, or import them from a price list. | Adicione o primeiro vinho, ou importe-os de uma tabela de preços. |
| `noWinesBodyEarly`, until Import | Add your first wine. | Adicione o primeiro vinho. |
| `noMatch` | No wines match these filters. | Nenhum vinho corresponde a estes filtros. |
| `loadMoreFailed` | Couldn't load more wines. Try again. | Não foi possível carregar mais vinhos. Tente de novo. |
| `sharedLinkNone` | Set the shared link to show your published wines. | Defina o link partilhado para mostrar os vinhos publicados. |
| `sharedLinkNoneReadOnly` | No shared link yet. | Ainda sem link partilhado. |
| `copy` | Copy | Copiar |
| `copied` | Copied | Copiado |
| `open` | Open | Abrir |
| `noWhatsapp` | Buyers can't contact you or send you a cart until you add your WhatsApp. | Os compradores não o podem contactar nem enviar um carrinho até adicionar o seu WhatsApp. |
| `noWhatsappContact`, before the Cart milestone | Buyers can't contact you until you add your WhatsApp. | Os compradores não o podem contactar até adicionar o seu WhatsApp. |
| `addWhatsapp` | Add WhatsApp | Adicionar WhatsApp |
| `priceWithSize` | {{price}} · {{size}} | {{price}} · {{size}} |
| `sizeWithUnits` | {{units}} × {{size}} | {{units}} × {{size}} |
