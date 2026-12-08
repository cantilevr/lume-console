# Import

`/accounts/{accountId}/cellar/imports/new`, in `features/cellar`: the seller hands over their own
files, a price list, a PDF catalogue or photos of labels, and an AI model reads them into draft wines.
It needs `cellar:imports:start`, and uploading a file `cellar:imports:upload`, which every role
that starts imports holds.

Made of `Page`, `PageHeader` ("Import wines", a line under it), `ImportFiles` (a `DropZone` and a
`FileRow` per file) and "Start the import".

## Calls

| Call | When |
|---|---|
| `POST /accounts/{accountId}/cellar/imports/upload`, `usePrepareImportUpload`, then the `PUT` to storage | Each file, as soon as it's picked or dropped |
| `POST /accounts/{accountId}/cellar/imports`, `useStartImport` | "Start the import", with every uploaded file's key |

- **Up to 10 files,** each an XLSX, a CSV, a PDF, or a PNG, JPEG or WebP photo, up to 10 MB, checked
  before anything is sent, from the request's schema. A file over the limit, or of another type, shows
  its sentence on its row and isn't uploaded; the 11th file isn't added, with "Up to 10 files."
- **Each file uploads at once,** two at a time, each giving up after 120 seconds. Its row shows a
  spinner and "Uploading", then a tick. A row's Remove takes it out; an uploaded file removed this way
  is left for the API's sweep.
- **"Start the import"** is on once one file has uploaded and none is still uploading. It sends the
  keys in the order shown. The answer is the import, `RUNNING`, and Console goes to its page,
  replacing this one in the history.
- **A refusal on a file,** `keys[2]`, shows on that file's row: the API checks every file again when
  it starts. `keys` holds only the uploaded files, in the order shown, so `keys[i]` is the i-th
  uploaded row, not counting rows refused before sending.
- **One import at a time:** while another is running, Start is refused with 409
  `cellar.import.running`. A `FormAlert` above Start says so, with "See the running import", to its
  page when the answer names it, otherwise "Go to Wines". The files stay, to start once it's done.
- A size refusal's `{{size}}` comes from the picked file, which Console has whether the refusal is its
  own or the API's.
- A file that can't upload shows "Couldn't upload this file." on its row, with Try again.
- Leaving with files picked but not started asks first: "Leave without importing?", since the
  uploads would be lost.
- The tab's title is "Import · Casa Ferreira · lume".

## States

| State | Shows | Owner |
|---|---|---|
| [Nothing yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import) | The drop zone, with "Choose files" | `ImportFiles` |
| [Dragging over](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-dragging) | The drop zone highlighted | `DropZone` |
| [Uploading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-uploading) | Each row's spinner; Start waits | `ImportFiles` |
| [Uploaded](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-uploaded) | Each row's tick; Start on | `ImportFiles` |
| [A file refused before sending](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-refused) | Its row, with the sentence; it doesn't count | `ImportFiles` |
| [A file that couldn't upload](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-failed-upload) | Its row, with Try again | `ImportFiles` |
| [Ten files](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-ten) | The drop zone disabled, "Up to 10 files." | `ImportFiles` |
| [Starting](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-starting) | Start's spinner | The page |
| [A file refused on starting](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-refused-on-start) | Its row, with the API's sentence; Start stays on once it's removed | `ImportFiles` |
| [Another import running](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-running) | `FormAlert` above Start, with "See the running import" | The page |
| [Couldn't start](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#new-import-start-failed) | `FailureAlert` above Start, with the reference | The page |

## Text

| Key | English | Portuguese |
|---|---|---|
| `importTitle` | Import wines | Importar vinhos |
| `importHint` | Your price list, catalogue or photos of the labels. We read them into draft wines for you to check. | A sua tabela de preços, catálogo ou fotografias dos rótulos. Lemo-los e criamos rascunhos para rever. |
| `dropFiles` | Drop files here, or | Largue os ficheiros aqui, ou |
| `chooseFiles` | Choose files | Escolher ficheiros |
| `filesHint` | XLSX, CSV, PDF, PNG, JPEG or WebP, up to 10 MB each. Up to 10 files. | XLSX, CSV, PDF, PNG, JPEG ou WebP, até 10 MB cada. Até 10 ficheiros. |
| `startImport` | Start the import | Iniciar importação |
| `uploaded` | Uploaded | Carregado |
| `uploadFailed` | Couldn't upload this file. | Não foi possível carregar este ficheiro. |
| `tryAgain` | Try again | Tentar de novo |
| `removeFile` | Remove | Remover |
| `leaveImportTitle` | Leave without importing? | Sair sem importar? |
| `leaveImportBody` | The files you added here will be lost. | Os ficheiros que adicionou aqui perdem-se. |
| `leave` | Leave | Sair |
| `stay` | Stay | Ficar |
| `startFailed` | Couldn't start the import. Try again. | Não foi possível iniciar a importação. Tente de novo. |
| `cellar.import.too_many_files` | Up to {{max}} files. | Até {{max}} ficheiros. |
| `cellar.import.files_required` | Add a file first. | Adicione primeiro um ficheiro. |
| `cellar.import.wrong_type` | Use an XLSX, CSV, PDF, PNG, JPEG or WebP file. | Use um ficheiro XLSX, CSV, PDF, PNG, JPEG ou WebP. |
| `cellar.import.too_large` | Up to 10 MB. This file is {{size}} MB. | Até 10 MB. Este ficheiro tem {{size}} MB. |
| `cellar.import.running` | Another import is still running. Start this one once it's done. | Outra importação ainda está a decorrer. Inicie esta quando terminar. |
| `seeRunningImport` | See the running import | Ver a importação em curso |
| `cellar.import.not_uploaded` | This file didn't arrive. Remove it and add it again. | Este ficheiro não chegou. Remova-o e adicione-o de novo. |
