# Home

`/accounts/{accountId}`, in `features/account`: the account at a glance, and a card for each module
you may use. Cellar's card is the first.

Made of `Page`, `PageHeader` (the logo in its image slot, the name, "Edit details"),
`AccountSummary`, a `DescriptionList`: the WhatsApp contact, formatted as `+351 912 345 678` with
`libphonenumber-js`, and each product on as a `Badge` with its name (see `language.md`); then the
modules' cards, a `ModuleCard` each, which each feature exports from its `index.ts`.

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/cellar/wines?status=PUBLISHED&limit=1&count=true` and `?status=DRAFT&...`, `cellar`'s `useWineCounts` | Opening, with Cellar's module (Cellar on and `cellar:wines:list`), and coming back to the tab past `staleTime` |

- **Cellar's card,** `CellarCard`, from `features/cellar`, handed to the home by `app/modules.ts` (see
  `features.md`): "Cellar", "12 published, 3 drafts", the
  shared link (`SharedLinkLine`, see `wines.md`) in its body, whatever the counts' state, and "Open
  Cellar", to Wines. With no wines yet it
  says "No wines yet.", and, with `cellar:wines:add`, offers "Add a wine" beside its name. It shows
  only with Cellar's module (`hasModule('cellar')`, see `access.md`).
- The counts load in the route's loader, `account`'s `loadHome`, which loads each module's card you
  have, so the home shows its skeleton while they do; if they can't load, the card shows "Couldn't
  load the wines." in place of the counts, and the rest of the home shows. A stream message about a
  wine refreshes them. While they reload after a failure, "Couldn't load the wines." stays until they
  arrive; if they fail to reload while counts are on screen, the counts stay. A bar stands in for them
  only while they load with nothing to show, when the card appears without its loader having run.

## Milestones

The Cellar card comes with the Catalogue milestone, without the shared link, which comes with Shared
catalogue. Its counts refresh on a stream message from the Import milestone, which brings live updates;
until then, when the page is opened or the tab comes back.

## States

| State | Shows | Owner |
|---|---|---|
| As an owner | The logo, the name, "Edit details", the WhatsApp contact and the products on | The page |
| Without `account:details:change` | The same, without "Edit details" | The page |
| Nothing set yet | The initials for the logo, "Not set" for WhatsApp, "No products on yet" | `AccountLogo`, for the initials; `AccountSummary` |
| In one account only | The account at the top of the sidebar is only a label | The shell |
| [Cellar on](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#home-cellar) | The Cellar card: the counts, the shared link, "Open Cellar" | `CellarCard` |
| [Cellar, no wines yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#home-cellar-empty) | The card's "No wines yet.", with "Add a wine" | `CellarCard` |
| [Counts couldn't load](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#home-cellar-failed) | The card's "Couldn't load the wines." in place of the counts; the rest of the home shows | `CellarCard` |
| Counts loading again | After a failure, "Couldn't load the wines." until they arrive; with counts on screen, the counts, even if loading them again fails | `CellarCard` |
| No module you may use | No cards | The page |

"Edit details" goes to `/accounts/{accountId}/settings/details`. The tab's title is "Home · Casa Ferreira
· lume". While it loads it shows its skeleton,
`HomeSkeleton`, the route's `pendingComponent` (see `data.md`): the header, the summary, and a
`ModuleCardSkeleton` for each module you have, with a bar for its line.

## Text

| Key | English | Portuguese |
|---|---|---|
| `home` | Home | Início |
| `editDetails` | Edit details | Editar detalhes |
| `whatsapp` | WhatsApp | WhatsApp |
| `products` | Products | Produtos |
| `notSet` | Not set | Não definido |
| `noProducts` | No products on yet | Ainda sem produtos ativos |
| `cellarCounts`, in `cellar` | {{published}}, {{drafts}} | {{published}}, {{drafts}} |
| `publishedCount_one`, in `cellar` | {{count}} published | {{count}} publicado |
| `publishedCount_other`, in `cellar` | {{count}} published | {{count}} publicados |
| `draftCount_one`, in `cellar` | {{count}} draft | {{count}} rascunho |
| `draftCount_other`, in `cellar` | {{count}} drafts | {{count}} rascunhos |
| `openCellar`, in `cellar` | Open Cellar | Abrir Cellar |
| `noWinesShort`, in `cellar` | No wines yet. | Ainda sem vinhos. |
| `countsFailed`, in `cellar` | Couldn't load the wines. | Não foi possível carregar os vinhos. |
