# A wine

`/accounts/{accountId}/cellar/wines/{wineId}`, in `features/cellar`: one wine, its photo, technical
sheet and form, and publishing it. It needs `cellar:wines:view`.

Made of `Page`, `PageHeader` (`WineThumbnail` in its image slot, the name, `WineStatusBadge` in its badge slot,
Publish or Unpublish, and a menu with Remove), `MissingAlert` for a draft, `PhotoField` and `SheetField`
side by side in `FieldColumns`, a `Separator` and `WineForm` (see `add-wine.md`), or, without
`cellar:wines:change`, `SheetField`, a `Separator` and `WineDetails`, a `DescriptionList`.

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/cellar/wines/{wineId}`, `useWine` | Opening; "Load the latest"; a stream message about it |
| `PUT /accounts/{accountId}/cellar/wines/{wineId}`, `useChangeWine` | Save, with the whole form and the version |
| `PUT .../published`, `usePublishWine` | Publish, with the cache's version |
| `DELETE .../published?version=`, `useUnpublishWine` | Unpublish |
| `DELETE .../{wineId}?version=`, `useRemoveWine` | Remove, once confirmed |
| `GET /accounts/{accountId}/cellar/suggestions?field=&prefix=`, `useSuggestions` | Typing in the producer, region or a grape, as on Add a wine (see `add-wine.md`) |
| `POST .../photo/upload`, `usePreparePhotoUpload`, then the `PUT` to storage, then `PUT .../photo`, `useChangePhoto` | A photo picked or dropped, with `cellar:photos:upload` and `cellar:photos:change` |
| `DELETE .../photo?version=`, `useRemovePhoto` | Remove the photo, once confirmed, with `cellar:photos:remove` |
| `POST .../sheet/upload`, `usePrepareSheetUpload`, then the `PUT` to storage, then `PUT .../sheet`, `useChangeSheet` | A PDF picked or dropped, with `cellar:sheets:upload` and `cellar:sheets:change` |
| `DELETE .../sheet?version=`, `useRemoveSheet` | Remove the sheet, once confirmed, with `cellar:sheets:remove` |

- **Save sends the whole wine,** `ChangeWineRequest`, since the API replaces it: every field, the
  unchanged ones too, and each format with its `id`, so a format keeps its id while its price changes.
  The form counts changes and shows Discard and "Saved" as every form does (see `forms.md`).
  `useChangeWine` puts the answer in the cache as the wine, and loads the
  account's wine lists and counts again before it's done, so Wines shows the change; the tab's title
  follows it. When the wine is gone, on Save or on "Load the latest", the lists load again, so Wines
  no longer lists it, and so does the wine, whose 404 shows the `PageMessage`, and opens it again
  from the API, not the cache, when you come back to it.
- **Every answer is the wine with its new version,** so the photo, the sheet, Publish and the form
  never conflict with each other: each sends the cache's version, and the form takes the answer's with
  `takeVersion` when it was sent from the form's own (see `data.md`, Versions).
- **Publish is disabled while the wine is missing something,** and `MissingAlert` lists what, from the
  wine's `missing`: "To publish, add the producer, the alcohol and a format.": each of `missing`'s
  names read as its `missing.*` key, in the API's order, joined with `Intl.ListFormat` in the page's
  language (`{{fields}}`). It reads the saved wine,
  so typing a producer doesn't enable Publish until it's saved. With unsaved changes, Publish asks
  first: "Save your changes before publishing?", with Save and publish, and Cancel. Save and publish
  holds the dialog, its button with a spinner and Cancel and Escape waiting, until the form has saved
  and the wine is published, with the version the save answered. A save the form refuses closes it,
  the refusal shown in the form as Save's would be, and focus on its field when it has one; a failed
  publish closes it, with its toast. Publish and Unpublish wait while the form saves, so they never
  send the version that save replaces; each answer's version is taken by the form, as `data.md`'s
  Versions says. The photo's and the sheet's buttons, and a drop on either, wait while the form saves
  too. The page's changes to the wine go one at a time (`data.md`, Versions): Save pressed while the
  photo's or sheet's last request, Publish or Unpublish is out shows its spinner until that has
  answered, then sends the version it answered with, and Publish or Unpublish pressed while the
  photo's or sheet's last request is out shows its spinner the same way; a photo or sheet whose file
  reached storage while the form saves stays uploading until the save has answered, then sends the
  save's version.
- **Unpublish** takes the wine off the shared link at once, without asking: publishing it again puts
  it back. A seller hides a sold-out wine this way.
- **A published wine's form refuses a change that would leave it incomplete,** with
  `cellar.wine.incomplete`: the form's `FormAlert` names what's missing, the same way, "A published
  wine needs the producer. Unpublish it first, or fill it in." Publish refused as incomplete, a draft
  that changed elsewhere, reloads the wine, and `MissingAlert` shows what it's missing.
- **A 409 `conflict.stale` on a button,** Publish, Unpublish, Remove, or the photo's or sheet's, means
  the wine changed elsewhere since the cache's version: the wine refetches, and a toast says "This wine
  was changed by someone else. Check it and try again." What's typed in the form stays. The form's
  stale alert is only for the form's own saves.
- **Remove,** in the header's "More" menu, asks first, then goes to Wines, with a toast, "Wine
  removed.". Its photo and sheet go with it. Confirming is the decision: with unsaved changes in the
  form, Console goes to Wines without the leave guard asking. Once the removal answers,
  `useRemoveWine` stops reloading the wine (`stopReloadingWine`: coming back to the tab or
  reconnecting no longer asks for it, so the page can't turn into "This wine was removed." under the
  dialog), loads the account's wine lists and counts again, runs Wines' loader
  (`router.preloadRoute`), so the dialog waits until Wines has its list, cached or not, goes to
  Wines, then drops the wine from the cache, so coming back to it opens it from the API. If Wines'
  list fails, entering Wines asks for it once more before Wines shows its error, the dialog waiting
  through both. A failed removal, no answer, a 5xx or a code other than those below, shows
  its toast, with the reference when there's one, and the wine stays.
- **Changed by someone else:** when a stream message brings a newer version than the form's, the form
  shows its stale alert at once, keeping what you typed (see `live.md`). The header, photo and sheet
  show the newer wine straight away, since they're the cache's.
- **A wine that's gone:** a 404 `cellar.wine.not_found`, on opening, on any action, or when the wine
  reloads (coming back to the tab included, dropping what was typed), shows
  `PageMessage` "This wine was removed.", with "Go to Wines".
- The tab's title is "Quinta do Crasto Reserva 2019 · Casa Ferreira · lume": the producer, name and
  vintage, as far as they're set, else "Wine"; the header's title and the breadcrumb's last item are
  the same, the breadcrumb's from the cache, so a save renames it. While it loads it shows
  `WineSkeleton`.
- **Save refused as incomplete** names what's missing from the refusal's `missing`: `useChangeWine`
  reads it as `missingText` does, and hands it to the sentence as `{{fields}}`.
- **Without `cellar:wines:change`,** `WineDetails` shows the producer, name, region, grapes (joined
  with ", "), vintage, alcohol (`formattedPercent`), tasting notes and formats, "Not set" muted where
  empty. The name and notes read as the title does: in the page's language when the account has it,
  else in the account's main one. The formats are a list, one line each, its size then its price,
  `sizeWithPrice`, without its label: "6 × 750 ml · €70.00". No form is made.
- An address whose `wineId` isn't a UUID shows "Page not found", calling nothing (see `routing.md`).

### The photo

`PhotoField`, built as `LogoField` is (an `ImageField` around an `ImageFrame`, a `FileButton` and a
`ConfirmDialog`), with the photo's rules: PNG, JPEG or WebP, up to 5 MB, checked before sending
from the request's schema. A size refusal's `{{size}}` comes from the picked file, which Console has
whether the refusal is its own or the API's. The photo is shown whole, fitted inside the square, never cropped. Its
upload to storage gives up after 60 seconds. Its states are `LogoField`'s, with "photo" for "logo".

### The technical sheet

`SheetField`: a `FileField` holding a `FileRow` with a PDF icon, "Technical sheet" and "PDF",
opening the PDF in a new tab; Change and Remove beside it. With none, "Upload a technical sheet", a
`FileButton` for PDFs. A PDF dropped anywhere on the field uploads too. A PDF up to 10 MB, checked
before sending from the request's schema; a size refusal's `{{size}}` comes from the picked file, as
the photo's does. While it uploads, the row shows a spinner and "Uploading" in place of its buttons,
and focus, when it was inside the field, moves to the field itself.
The upload gives up after 120 seconds, 10 MB being longer on a slow line.

## Milestones

The page comes with the Catalogue milestone, publishing included: published is what the shared link
will show. Until the Shared catalogue milestone, `removeWineBody` and `removeSheetBody` don't name the
shared link: `removeWineBodyEarly` and `removeSheetBodyEarly`. Live updates come with the Import
milestone: until then, no stream message reloads the wine or shows the stale alert at once, and a
stale form is found by the 409 on saving.

## States

| State | Shows | Owner |
|---|---|---|
| [A draft, missing something](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-draft-missing) | The "Draft" badge; `MissingAlert` listing what; Publish disabled | The page |
| [A draft, complete](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-draft-complete) | The "Draft" badge; Publish on | The page |
| [Published](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine) | The "Published" badge; Unpublish | The page |
| [Publishing, unpublishing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-publishing) | The button's spinner, after `data.md`'s delay; both wait while the form saves | The page |
| [Publishing with changes](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-save-before-publish) | "Save your changes before publishing?", with Save and publish, and Cancel; Save and publish waits with a spinner until both answer | The page |
| [Couldn't publish](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-publish-failed) | A toast: "Couldn't publish the wine. Try again.", the reference when there's one | The page |
| [Couldn't unpublish](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-unpublish-failed) | A toast: "Couldn't unpublish the wine. Try again.", the reference when there's one | The page |
| [Publish refused as incomplete](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-publish-incomplete) | The wine reloads, and `MissingAlert` shows its `missing` | The page |
| [Refused as incomplete, on saving](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-save-incomplete) | The form's `FormAlert`, from the refusal's `missing` | `WineForm`, the form pattern |
| [Changed by someone else, on a button](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-changed-on-button) | The wine refetched, and the toast | The page |
| [Removing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-remove) | The dialog | The page |
| [Removing, waiting](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-removing) | The dialog's Remove shows a spinner, after `data.md`'s delay, until Wines has loaded its list; Cancel and Escape wait | The page |
| [Couldn't remove](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-remove-failed) | A toast: "Couldn't remove the wine. Try again.", the reference when there's one | The page |
| [Removed by someone else](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-gone) | `PageMessage` "This wine was removed." | The page |
| The form's states: [stale](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-stale), [one language](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-one-language) | As `add-wine.md`, and the stale alert at once on a stream message | `WineForm`, the form pattern |
| [Without `cellar:wines:change`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-read-only) | `WineDetails`: the values, "Not set" muted where empty, the formats as a list; no `PhotoField`, the photo being in the header; the sheet's row without its hint, or "Not set" | The page, for which parts show; `WineDetails` and `SheetField`, their values |
| [Without `cellar:wines:publish` or `:unpublish`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-no-publish) | No Publish or Unpublish | The page |
| [Without `cellar:wines:remove`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-no-remove) | No menu | The page |
| [Photo: none yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-none) | A bottle, "Upload a photo" | `PhotoField` |
| [Photo: uploading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-uploading) | The picture, dimmed, with a spinner, at once; the buttons wait | `PhotoField` |
| [Photo: done](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-done) | The new photo, "Saved" beside the hint for 3 seconds | `PhotoField` |
| [Photo: wrong type](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-wrong-type) | Under the photo, before sending; the old photo stays | `PhotoField` |
| [Photo: too large](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-too-large) | Under the photo, before sending, with the file's size | `PhotoField` |
| [Photo: failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-failed) | The old photo back, with the sentence and the reference when there's one | `PhotoField` |
| [Photo: removing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-remove) | The dialog | `PhotoField` |
| [Photo: removing failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-remove-failed) | Under the photo: "Couldn't remove the photo. Try again." | `PhotoField` |
| [Without the photo's permissions](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-photo-no-permission) | The photo, without Upload, Change or Remove | `PhotoField` |
| [Sheet: none yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-none) | "Upload a technical sheet" | `SheetField` |
| [Sheet: uploading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-uploading) | The row, with a spinner and "Uploading" | `SheetField` |
| [Sheet: done](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-done) | The new row, "Saved" beside the hint for 3 seconds | `SheetField` |
| [Sheet: wrong type](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-wrong-type) | Under the row, before sending; the old sheet stays | `SheetField` |
| [Sheet: too large](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-too-large) | Under the row, before sending, with the file's size | `SheetField` |
| [Sheet: failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-failed) | The old sheet stays, with the sentence and the reference when there's one | `SheetField` |
| [Sheet: removing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-remove) | The dialog | `SheetField` |
| [Sheet: removing failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-remove-failed) | Under the row: "Couldn't remove the technical sheet. Try again." | `SheetField` |
| [Without the sheet's permissions](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#wine-sheet-no-permission) | The row, without Change or Remove; none, "Not set" | `SheetField` |

## Text

| Key | English | Portuguese |
|---|---|---|
| `wine` | Wine | Vinho |
| `publish` | Publish | Publicar |
| `unpublish` | Unpublish | Despublicar |
| `more` | More | Mais |
| `remove` | Remove | Remover |
| `missingTitle` | Not published yet | Ainda não publicado |
| `missingBody` | To publish, add {{fields}}. | Para publicar, adicione {{fields}}. |
| `missing.producer` | the producer | o produtor |
| `missing.alcohol` | the alcohol | o álcool |
| `missing.name` | a name | um nome |
| `missing.offers` | a format | um formato |
| `cellar.wine.incomplete` | A published wine needs {{fields}}. Unpublish it first, or fill it in. | Um vinho publicado precisa de {{fields}}. Despublique-o primeiro, ou preencha. |
| `saveBeforePublishTitle` | Save your changes before publishing? | Guardar as alterações antes de publicar? |
| `saveAndPublish` | Save and publish | Guardar e publicar |
| `publishFailed` | Couldn't publish the wine. Try again. | Não foi possível publicar o vinho. Tente de novo. |
| `unpublishFailed` | Couldn't unpublish the wine. Try again. | Não foi possível despublicar o vinho. Tente de novo. |
| `removeWineTitle` | Remove this wine? | Remover este vinho? |
| `removeWineBody` | It leaves the shared link, with its photo and technical sheet. This can't be undone. | Sai do link partilhado, com a fotografia e a ficha técnica. Não é possível desfazer. |
| `wineRemoved` | Wine removed. | Vinho removido. |
| `removeWineBodyEarly`, before Shared catalogue | Its photo and technical sheet go with it. This can't be undone. | A fotografia e a ficha técnica vão com ele. Não é possível desfazer. |
| `changedElsewhere` | This wine was changed by someone else. Check it and try again. | Este vinho foi alterado por outra pessoa. Verifique-o e tente de novo. |
| `removeFailed` | Couldn't remove the wine. Try again. | Não foi possível remover o vinho. Tente de novo. |
| `cellar.wine.not_found` | This wine was removed. | Este vinho foi removido. |
| `goToWines` | Go to Wines | Ir para Vinhos |
| `photo` | Photo | Fotografia |
| `photoHint` | PNG, JPEG or WebP, up to 5 MB. | PNG, JPEG ou WebP, até 5 MB. |
| `uploadPhoto` | Upload a photo | Carregar fotografia |
| `listing.photo.wrong_type` | Use a PNG, JPEG or WebP file. | Use um ficheiro PNG, JPEG ou WebP. |
| `listing.photo.too_large` | Up to 5 MB. This file is {{size}} MB. | Até 5 MB. Este ficheiro tem {{size}} MB. |
| `photoFailed`, also `listing.photo.not_uploaded` | Couldn't upload the photo. Try again. | Não foi possível carregar a fotografia. Tente de novo. |
| `removePhotoTitle` | Remove the photo? | Remover a fotografia? |
| `removePhotoBody` | A bottle shows in its place. | No seu lugar, aparece uma garrafa. |
| `photoRemoveFailed` | Couldn't remove the photo. Try again. | Não foi possível remover a fotografia. Tente de novo. |
| `sheet` | Technical sheet | Ficha técnica |
| `sheetHint` | A PDF, up to 10 MB. | Um PDF, até 10 MB. |
| `uploadSheet` | Upload a technical sheet | Carregar ficha técnica |
| `uploading` | Uploading | A carregar |
| `cellar.sheet.wrong_type` | Use a PDF file. | Use um ficheiro PDF. |
| `cellar.sheet.too_large` | Up to 10 MB. This file is {{size}} MB. | Até 10 MB. Este ficheiro tem {{size}} MB. |
| `sheetFailed`, also `cellar.sheet.not_uploaded` | Couldn't upload the technical sheet. Try again. | Não foi possível carregar a ficha técnica. Tente de novo. |
| `removeSheetTitle` | Remove the technical sheet? | Remover a ficha técnica? |
| `removeSheetBody` | Buyers won't see it on the shared link. | Os compradores deixam de a ver no link partilhado. |
| `removeSheetBodyEarly`, before Shared catalogue | It's removed from the wine. | É removida do vinho. |
| `sheetRemoveFailed` | Couldn't remove the technical sheet. Try again. | Não foi possível remover a ficha técnica. Tente de novo. |
| `change` | Change | Alterar |
| `notSet` | Not set | Não definido |
| `sizeWithPrice` | {{size}} · {{price}} | {{size}} · {{price}} |
