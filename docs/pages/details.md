# Details

`/accounts/{accountId}/settings/details`, in `features/account`: the account's logo, which takes
effect as soon as a file is picked, and its name and WhatsApp contact, saved with Save. It needs
`account:accounts:view`.

Made of `Page`, `PageHeader`, `LogoField` (an `ImageField` around an `ImageFrame`, with a `FileButton`
and a `ConfirmDialog`), a `Separator`, the form (see `forms.md`) and, without permission to change, a
`DescriptionList`. `LogoField` shows in both.

## Calls

| Call | When |
|---|---|
| `PATCH /accounts/{accountId}`, `useChangeAccountDetails` | Save |
| `GET /accounts/{accountId}`, `useReloadAccount` | "Load the latest", after `conflict.stale` |
| `POST /accounts/{accountId}/logo/upload`, `usePrepareLogoUpload` | A file picked or dropped |
| The prepared URL, `PUT`, straight to storage | Then |
| `PUT /accounts/{accountId}/logo`, `useChangeLogo` | Then, with the key and the version |
| `DELETE /accounts/{accountId}/logo?version=`, `useRemoveLogo` | Remove, once confirmed |

- Each answer is the account, with its new version, so changing the logo with unsaved edits in the
  form never conflicts with them: `LogoField` sends the cache's version, and the form takes the answer's
  with `takeVersion` when the logo was sent from the form's own (see `data.md`, Versions).
- The logo is shown whole, fitted inside a square on a muted background, never cropped.
- The WhatsApp contact shows, and starts in the form, formatted: `+351 912 345 678`, with
  `formattedWhatsapp` (`components/whatsapp.ts`), which the home's summary uses too.
- The tab's title is "Details · Casa Ferreira · lume", and follows a new name once it's saved
  (`useChangeAccountDetails` invalidates the router). While it loads it shows its
  [skeleton](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#skeleton-details), `DetailsSkeleton`,
  the route's `pendingComponent`: the header, the logo's place and two fields (see `data.md`).
- The upload to storage is a plain `fetch` `PUT`, with the declared `Content-Type` and no retries;
  its failure counts as no answer.
- `LogoField` checks a file before sending anything: its type must be `image/png`, `image/jpeg` or
  `image/webp` (an empty type is a wrong one), and its size at most 2,097,152 bytes. Of several files
  dropped, only the first counts. It names its two codes, `account.logo.wrong_type` and
  `account.logo.too_large`, itself, from the request's schema (`checkedLogo`, beside
  `usePrepareLogoUpload`); the size shows in MB with one decimal, rounded up, so a file just over the limit never reads as
  2.0 MB, 1 MB being 1,048,576 bytes, through i18next's number format. The API's own refusal of those two codes on the key reads the same, with
  the picked file's size.
- A file can also be dropped on the logo, with the permissions to upload; not while one is uploading
  or removing.
- After the logo is removed, focus goes to "Upload a logo", since Remove went with it; to the logo's
  group, its legend, for someone who may only remove it. Cancelling, or a removal that fails, gives
  focus back to Remove.
- Once Remove is confirmed, the dialog waits for the answer: its Cancel is disabled and Escape does
  nothing, so closing it never reads as cancelled while the logo is removed.
- The upload to storage gives up after 60 seconds, as no answer: 2 MB on a slow phone connection can
  take longer than the API client's 30.
- A file dropped when the logo doesn't take one (without the permissions, or while busy) is ignored,
  and kept from the browser, which would open it in the tab.
- Without `account:details:change` the name and WhatsApp are shown as values. The logo's buttons
  follow `account:logo:upload` and `:change` together (Upload, Change) and `:remove` (Remove); with none,
  the logo is only shown.

The logo, from picking a file to the new logo:

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant L as LogoField
  participant API as lume-api
  participant S as Storage
  P->>L: picks or drops a file
  L->>L: PNG, JPEG or WebP, up to 2 MB?
  alt no
    L-->>P: under the logo, and nothing is sent
  end
  L-->>P: the picture, dimmed, with a spinner
  L->>API: POST .../logo/upload, its type and size
  API-->>L: a URL for 10 minutes, and a key
  L->>S: PUT the file to the URL
  L->>API: PUT .../logo, the key and the version
  alt refused, stale, or no answer at any step
    L-->>P: the old logo back, with the sentence, or the alert
  end
  API-->>L: the account, with the new logo and version
  L-->>P: the new logo, and Saved
```

## States

| State | Shows | Owner | Design |
|---|---|---|---|
| Nothing changed | Save disabled | The form pattern | [details](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details) |
| Changed | Save on, Discard | The form pattern | [details-changed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-changed) |
| Fields refused | The name over 80 characters, the number not in international form | The page: one before sending, one from the API | [details-errors](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-errors) |
| Saving | Save's spinner | The form pattern | [details-saving](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-saving) |
| Saved | "Saved" beside Save | The page: what's sent and what's shown after | [details-saved](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-saved) |
| Changed by someone else | The alert, with "Load the latest" | The form pattern | [details-stale](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-stale) |
| Couldn't save | The alert, with the reference | The form pattern | [details-failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-failed) |
| Leaving with changes | The dialog | The form pattern | [details-leave](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-leave) |
| Without permission to change | Values only | The page | [details-read-only](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details-read-only) |
| Logo: none yet | The initials, "Upload a logo" | `LogoField` | [logo-none](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-none) |
| Logo: a logo | The logo, Change, Remove | `LogoField` | [details](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#details) |
| Logo: uploading | The picture, dimmed, with a spinner, at once (an exception to `data.md`'s delay, as designed); the buttons wait | `LogoField` | [logo-uploading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-uploading) |
| Logo: done | The new logo, "Saved" beside the hint for 3 seconds, in a polite status region; not after removing | `LogoField` | [logo-done](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-done) |
| Logo: wrong type | Under the logo, before sending; the old logo stays | `LogoField` | [logo-wrong-type](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-wrong-type) |
| Logo: too large | Under the logo, before sending; the old logo stays | `LogoField` | [logo-too-large](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-too-large) |
| Logo: failed | The old logo back, with the code's sentence, or "Couldn't upload the logo. Try again." and the reference; for no answer, a 5xx, or storage refusing the `PUT` (no reference then). A 403 `access.denied` or `product.off` shows nothing here: the toast says it | `LogoField` | [logo-failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-failed) |
| Logo: stale | The form's alert, under the logo; "Load the latest" reloads the account, not the form's fields; if it can't load, the alert goes and "Check your connection and try again." shows under the logo | `LogoField` | [logo-stale](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-stale) |
| Logo: removing | The dialog, then the initials | `LogoField` | [logo-remove](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-remove) |
| Logo: removing, waiting | The dialog's Remove shows a spinner, after `data.md`'s delay; Cancel and Escape wait too | `LogoField` | [logo-removing](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-removing) |
| Logo: removing failed | Under the logo: "Couldn't remove the logo. Try again.", the reference when there's one | `LogoField` | [logo-remove-failed](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#logo-remove-failed) |

## Text

| Key | English | Portuguese |
|---|---|---|
| `detailsTitle` | Details | Detalhes |
| `detailsHint` | The name, logo and contact your customers see. | O nome, o logótipo e o contacto que os seus clientes veem. |
| `logo` | Logo | Logótipo |
| `logoHint` | PNG, JPEG or WebP, up to 2 MB. | PNG, JPEG ou WebP, até 2 MB. |
| `uploadLogo` | Upload a logo | Carregar logótipo |
| `change` | Change | Alterar |
| `remove` | Remove | Remover |
| `account.logo.wrong_type` | Use a PNG, JPEG or WebP file. | Use um ficheiro PNG, JPEG ou WebP. |
| `account.logo.too_large` | Up to 2 MB. This file is {{size}} MB. | Até 2 MB. Este ficheiro tem {{size}} MB. |
| `logoFailed`, also for `account.logo.not_uploaded` | Couldn't upload the logo. Try again. | Não foi possível carregar o logótipo. Tente de novo. |
| `logoRemoveFailed` | Couldn't remove the logo. Try again. | Não foi possível remover o logótipo. Tente de novo. |
| `removeLogoTitle` | Remove the logo? | Remover o logótipo? |
| `removeLogoBody` | The account's initials are shown in its place. | No seu lugar, aparecem as iniciais da conta. |
| `cancel` | Cancel | Cancelar |
| `name` | Name | Nome |
| `whatsapp` | WhatsApp | WhatsApp |
| `whatsappHint` | In international form, such as +351 912 345 678. | Em formato internacional, como +351 912 345 678. |
| `notSet` | Not set | Não definido |
| `account.name.too_long` | Up to {{max}} characters. | Até {{max}} caracteres. |
| `account.name.required` | Enter the account's name. | Escreva o nome da conta. |
| `account.whatsapp.invalid` | Enter the number in international form, starting with +. | Escreva o número em formato internacional, a começar por +. |
