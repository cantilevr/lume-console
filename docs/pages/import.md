# An import

`/accounts/{accountId}/cellar/imports/{importId}`, in `features/cellar`: an import's progress, then
the draft wines it made. It needs `cellar:imports:view`. The address keeps it, so the seller can
leave and come back.

Made of `Page`, `PageHeader`, and, by the import's status, `ImportRunning`, `WineTable`, or
`PageMessage`.

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/cellar/imports/{importId}`, `useImport` | Opening; a stream message about it or one of its wines; a reconnect; coming back to the tab |

- **While it runs,** the page waits for the import's `change` message on the account's stream (see
  `live.md`), then refetches it. There's no polling: a message missed while the stream was down is
  caught up on its reconnect, or when the seller comes back to the tab.
- **Once it's done,** the page lists the draft wines it made, with Wines' own `WineTable`, each opening
  its wine. They come whole with the import, in Wines' order, all at once: an
  import makes 200 at most, so there's no "Load more". A wine the seller has since published shows as
  published; one removed is no longer there.
- **When it fails,** the page says why, from its `failure`, with "Try with other files", which opens
  `imports/new`. The files aren't kept for another try.
- The tab's title is "Import · Casa Ferreira · lume". While it loads it shows `ImportSkeleton`.

## States

| State | Shows | Owner |
|---|---|---|
| [Running](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-running) | A spinner, "Reading your files", and "This usually takes a minute or two. You can leave this page: the drafts will be in Wines." | `ImportRunning` |
| [Taking longer](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-taking-longer) | After 5 minutes running, by the import's `startedAt`, which `ImportResponse` needs to carry: "This is taking longer than usual. You can leave this page and come back later." | `ImportRunning` |
| [Failed, too much](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-too-much) | `PageMessage`: "These files hold too much to read at once", "Try fewer files, or split the list.", with "Try with other files" | The page |
| [Done](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-done) | "{{count}} draft wines", "Check each one and publish it when it's ready.", and the table | The page |
| [Failed, unreadable](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-unreadable) | `PageMessage`: "Couldn't read these files", "Try clearer photos, or a spreadsheet.", with "Try with other files" | The page |
| [Failed, no wines](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-no-wines) | `PageMessage`: "No wines found", "These files don't seem to list any wines.", with "Try with other files" | The page |
| [Not found](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#import-gone) | `PageMessage` "This import is no longer available.", with "Go to Wines": imports are deleted 30 days after they finish | The page |

## Text

| Key | English | Portuguese |
|---|---|---|
| `importOne` | Import | Importação |
| `reading` | Reading your files | A ler os seus ficheiros |
| `readingHint` | This usually takes a minute or two. You can leave this page: the drafts will be in Wines. | Costuma demorar um ou dois minutos. Pode sair desta página: os rascunhos vão estar em Vinhos. |
| `importDone_one` | {{count}} draft wine | {{count}} vinho em rascunho |
| `importDone_other` | {{count}} draft wines | {{count}} vinhos em rascunho |
| `importDoneHint` | Check each one and publish it when it's ready. | Reveja cada um e publique-o quando estiver pronto. |
| `cellar.import.unreadable` | Couldn't read these files | Não foi possível ler estes ficheiros |
| `unreadableHint` | Try clearer photos, or a spreadsheet. | Experimente fotografias mais nítidas, ou uma folha de cálculo. |
| `cellar.import.no_wines` | No wines found | Nenhum vinho encontrado |
| `noWinesHint` | These files don't seem to list any wines. | Estes ficheiros não parecem ter vinhos. |
| `takingLonger` | This is taking longer than usual. You can leave this page and come back later. | Está a demorar mais do que o costume. Pode sair desta página e voltar mais tarde. |
| `cellar.import.too_much`, the failure | These files hold too much to read at once | Estes ficheiros têm demasiado para ler de uma vez |
| `tooLargeHint` | Try fewer files, or split the list. | Experimente menos ficheiros, ou divida a lista. |
| `tryOtherFiles` | Try with other files | Experimentar outros ficheiros |
| `cellar.import.not_found` | This import is no longer available. | Esta importação já não está disponível. |
| `goToWines` | Go to Wines | Ir para Vinhos |
