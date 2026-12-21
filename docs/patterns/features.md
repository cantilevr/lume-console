# Features

How Console's code is laid out, and what may use what. It follows the API's modules.

```
src/
  app/                      puts the app together; nothing imports it
    main.tsx                starts React: Sentry, the query client, the router, i18next
    i18n.ts                 gathers every namespace, starts i18next, and types its keys
    router.tsx              makes the router from the route tree, with the query client in its context
    modules.ts              each product module's parts for the account's pages (below)
    routes/
      __root.tsx            the providers, the tab's title, and the page for an error nothing else caught
      sign-in.tsx           holds a link's token, else signed out only; draws identity's SignInPage
      connect.tsx           loads you, the agent's request and your accounts; draws account's ConnectPage
      _signedIn.tsx         loads you; a 401 sends you to /sign-in; sets Sentry's user and the language
      _signedIn/accounts/$accountId.tsx   loads the account and your accounts, and draws the shell
    shell/                  account-shell.tsx, account-switcher.tsx, shell-nav.tsx, person-menu.tsx,
                            top-bar.tsx, place.ts (where a route is, for the top bar), and its messages/
  platform/                 what every feature uses, and nothing about any one feature
    api/                    the client's setup, the query client, the 401 and 403 handling, isApiFailure, isUnreachable,
                            uploadToStorage: the plain fetch PUT to a prepared URL, failing as no answer, giving up
                            after 60 seconds or the time it's given,
                            inTurn: work on one key that waits for the work before it
    access/                 account-query.ts, held.ts, use-access.ts, can.tsx, use-action.ts, needs.ts, no-access-page.tsx,
                            product-off-page.tsx
    forms/                  useLumeForm, LumeForm, FieldFrame, TextField, ComboboxField, NumberField, MoneyField,
                            TagsField, TranslatedField, FormatsField, FormActions, useSavedFor
    i18n/                   i18next's setup, the platform namespace, textFor, formattedMoney, formattedNumber,
                            formattedPercent, formattedDate and formattedDateTime,
                            legalUrl: a legal text's address on lumeserve.com, in a language
    errors/                 the error pages, FormAlert, failureOf, Reference, referenceOf, causedByConsole, Sentry
    loading/                useDelayedPending, and the pending times the router uses
    testing/                renderRoute, answer, refuse, noAnswer, accessibilityViolations; the one part of platform/ that imports app/
    document/               watchPointer: data-pointer on <html>; useFocusOnMount; useFocusAfterRemoving: focus
                            on Upload, else the field, once a removed image or file is gone; keepFocusIn: focus
                            on a field when what has focus inside it is about to go
    live/                   the account's stream: useAccountStream, onChange, openStream
  ui/                       the components every page is built from: shadcn's, and Console's own on them
  features/
    identity/               signing in, you, your language, an agent's request, the connected agents
    account/                the home, the details, the logo, the shared link, the languages, choosing an account,
                            connecting an agent
    cellar/                 the wines, their photos and sheets, publishing, imports, the home's card
test/                       the tests, mirroring src/ path for path, and builders/ for their data
```


```mermaid
flowchart TB
  app["app/"]
  identity["features/identity"]
  account["features/account"]
  platform["platform/"]
  client["lume-api-client"]
  ui["ui/"]
  tokens["lume-tokens"]
  app --> identity
  app --> account
  app --> cellar
  app --> platform
  cellar["features/cellar"]
  cellar -- "index.ts only" --> account
  app -- "modules.ts: each module's card, its loader, and link line" --> account
  cellar --> platform
  cellar -- "api/ only" --> client
  cellar --> ui
  account -- "index.ts only" --> identity
  identity --> platform
  account --> platform
  identity -- "api/ only" --> client
  account -- "api/ only" --> client
  platform --> client
  identity --> ui
  account --> ui
  platform --> ui
  app --> ui
  ui --> tokens
```

An arrow is an import. Features import each other only through `index.ts`, and the client only from
their `api/`.

## A feature

```
features/account/
  index.ts                  what other features, and app/'s routes, may use
  model/                    account's own types for what it shows, which its hooks take and give
    account.ts              Account, Product, and what its forms send: AccountDetailsChange, LanguagesChange, AddressClaim
    logo.ts                 LogoUpload, LogoUploadTarget, LogoChange
    home-module.ts          HomeModule and NamedOnlyIn, the type of modules.ts' parts (below)
    connect.ts              ConnectRequest and ConnectableAccounts, for the connect page
  api/                      one file per use case, mapping the API's answers into model/
    use-account.ts          accountOf, the API's account as Account; useAccount, selecting it from
                            platform/access's accountQuery, whose cache keeps the API's answer;
                            loadAccount; accountName, for the tab's title
    use-my-accounts.ts      useMyAccounts, and startingPoint: where / and /accounts send you
    load-home.ts            loadHome, the home's loader, running each module's loadCard
    use-change-account-details.ts
    use-change-languages.ts
    use-prepare-logo-upload.ts  usePrepareLogoUpload, and checkedLogo: a file checked against the request's schema
    use-change-logo.ts
    use-remove-logo.ts
    use-sign-out-and-leave.ts  identity's sign-out, then forgetting the last account and going to /sign-in
    load-connect.ts         connectRequestOf, what the connect page was opened with, and loadConnect, its loader
    use-connectable-accounts.ts  your accounts holding identity:agents:connect, and the one to start on
  pages/
    home-page.tsx
    details-page.tsx
    languages-page.tsx
    choose-account-page.tsx
    connect-page.tsx        ConnectPage, ConnectGone and ConnectLoading, and the answer being sent
    no-account-page.tsx
    account-no-access-page.tsx
    account-failed-page.tsx
  components/               the parts its pages are made of
    outside-shell-page.tsx  the bar outside the shell: lume, your email and Sign out
    sign-out-button.tsx     Sign out, with its icon, which the spinner replaces: ghost on the bar, outline on No account
    account-logo.tsx
    account-summary.tsx
    connect-ask.tsx         Ask: the agent, the account, Allow and Cancel
    connect-message.tsx     Connect's messages: Invalid, Gone, No account
    connect-answer-button.tsx  ConnectAnswerButton, and ConnectAnswer: Allow or Cancel, disabled while either is sent, the spinner on the one pressed
    logo-field.tsx
    languages-field.tsx     the languages' boxes and, with two, the main language
    whatsapp.ts             formattedWhatsapp, for the home's summary and the details
  storage/                  what it keeps in this browser
    last-account.ts         the last account you opened, as lume.lastAccount
  messages/                 its words, which app/i18n.ts gathers (see language.md)
    pt.ts
    en.ts
```

- A feature uses `platform/`, and another feature only through its `index.ts`.
- A feature's folders are layers, as lume-cellar's are (its `docs/patterns/layout.md`), and lint
  keeps what each imports (see `conventions.md`, Rules lint enforces):

  | In a feature | Holds | Imports, of its own feature |
  |---|---|---|
  | `model/` | Its own types for what it shows, and pure functions on them | Only `model/` |
  | `api/` | One file per use case, mapping the API's answers into `model/` | `api/`, `model/`, `storage/` |
  | `components/`, `pages/` | Its parts and its pages, taking and showing `model/`'s types | `components/`, `pages/`, `model/`, and `api/`'s hooks and functions, never a type |
  | `storage/` | What it keeps in this browser | Nothing |
  | `index.ts`, `messages/` | What others may use; its words | Anything |

  Each but `storage/`, which uses only the browser, may also import `platform/` and another
  feature's `index.ts`; `components/` and `pages/` may also import `ui/`, and `model/` and `api/`
  never do. Console differs from lume-cellar in three ways:
  its components and pages call `api/`'s hooks, since a query runs in the browser, where lume-cellar
  calls the API on the server and passes the model down; a `model/` imports `platform/`, for
  `Language`; and `api/` keeps what the browser holds through `storage/`, which lume-cellar has no
  need for.
- `api/` has no `index.ts`: a page imports the hook it needs from its file.
- `model/` holds the feature's own types for what it shows, and is the contract between `api/` and
  its pages and components, as lume-cellar's features have: the API client's types appear only in
  `api/`, whose hooks take and give `model/`'s types, and a type a page or a component names comes
  from `model/`, never `api/`. The shell takes no type from `api/` either: not from the file, and not
  through `index.ts`, which exports, and re-exports, no type from `api/`. A query's cache keeps the
  API's answer, and its hook maps it with `select`, so `platform/`'s handling, which reads the
  answer, is unchanged. `identity`'s is `Me`, `SignInLinkRequest`, `Authorization` (an agent's request, with its `ClientKind`, and `vouchingHost`: its document's host, or none for an agent that registered itself) and `ConnectedAgent`; `account`'s also holds
  `HomeModule` (below); `cellar`'s is `Wine`, with its `Offer`s and `WineStatus`, which
  `api/use-wine.ts`' `wineOf` maps the API's wine into, the list's `WineFilterValues`, what its form
  sends (`NewWine`, `WineChange`), its uploads (`PhotoUpload`, `SheetUpload`, `UploadTarget`),
  `SuggestField`, and the home card's `WineCounts`; and its pure functions: `wine-name.ts`'
  `wineName` and `wineTitle`, a wine's name and title in a language, and `missing-text.ts`'
  `missingText`, the words naming a draft's missing fields, which `MissingAlert` and
  `useChangeWine`'s refusal both write. A model's union the API also has, as `Product` or
  `LogoType`, lists the same values: a value only the API has fails the mapping's type check, and
  one only the model has fails where it's sent back to the API or `platform/` (`hasModule`, a
  request). A wine's status, a string in the API's answer though lume-api only sends `DRAFT` or
  `PUBLISHED`, is cast to `WineStatus`.
- Routes live in `app/routes/`, since TanStack Router's plugin reads them only there. Each is a thin
  file: what the route needs first, its title, and which page it draws, imported from the feature's
  `index.ts`. What it checks with the API is a function in the feature's `api/`, as `isSignedIn`.
- A product is a folder in the same shape: `features/cellar/`, whose `api/live.ts` maps its stream
  messages (see `live.md`), and whose `index.ts` exports `useWineTitle`, for the top bar's breadcrumb on a wine, `CellarCard` and `loadWineCounts`, for the
  home, `CellarLinkLine`, for Shared link, and `countNamedOnlyIn` and `WinesDrafted`, for Languages.
- **`account` never imports a product** (lint enforces it), since a product imports `account`. `app/modules.ts` lists each
  product module's parts for the account's pages, `{ product, card, loadCard, linkLine, namedOnlyIn }`,
  typed by `account`'s model (`HomeModule`), and the home, Shared link and Languages routes pass them to their
  pages as props: the home's loader, `loadHome`, runs each `loadCard` whose module you have, and the
  home draws each `card` whose module you have,
  Shared link each `linkLine`, and Languages asks each `namedOnlyIn` for its count.
- `linkLine`, optional, is `ComponentType<{ link: string; hasWhatsapp: boolean; asValue: boolean }>`:
  the product's own line on Shared link, given the account's link (`https://cellar.lumeserve.com/quinta-x`),
  whether the account has a WhatsApp contact, and `asValue` for a reader without
  `account:address:claim`, who sees the link as a value, with no Copy and Open. Cellar's is
  `CellarLinkLine`. Shared link draws one for each module you have (`hasModule`).
- `namedOnlyIn`, optional, is `{ count(queryClient, accountId, language): Promise<number>; Sentence:
  ComponentType<{ count: number | null; language: Language }> }`, so `account` never knows a product's
  texts: on a Save that removes a language, Languages awaits each `count` of the modules you have (a
  failure is `null`), and its dialog draws each `Sentence`. Cellar's `count` is `countNamedOnlyIn`, on
  `queryClient.query` with `staleTime: 0`, so each Save counts afresh; its `Sentence`, `WinesDrafted`,
  says how many published wines go back to drafts, that some do for `null`, and nothing for 0. A new product adds
  its line to `modules.ts`, and `account` doesn't change.

## File names

Every file is named in kebab-case, as shadcn names the components it copies in; what it exports is
named as its kind is: `details-page.tsx` exports `DetailsPage`, `logo-field.tsx` exports `LogoField`,
`use-change-logo.ts` exports `useChangeLogo`. Route files follow TanStack Router's own names
(`__root.tsx`, `$accountId.tsx`), since the router reads them.

## What a page is made of

A page, a feature's component and the shell are made only of components: `ui/`'s, `platform/`'s and
their feature's. They hold no HTML elements and pass no `className` or `style`, so every visual decision
lives in `ui/`, and lint refuses anything else (see `conventions.md`).

`ui/` holds shadcn's components, added with its CLI, and Console's own built on them. It's the one place
HTML elements and Tailwind classes are written, and it takes every value from `lume-tokens`. It knows
nothing about lume: no data, no API, no copy (a word a component needs for itself comes from the app's
text through props), no router (a link is the app's own, through `asChild`).

- `sm:` and `md:` switch at lume-tokens' `breakpoint.sm` and `breakpoint.md`, set through its Tailwind
  plugin in `index.css`; code that needs a breakpoint reads it from `@cantilevr/lume-tokens`' `breakpoint`
  (`useIsMobile` reads `breakpoint.md`), never a number of its own.
- A control in `ui/` takes its height from `--control-height`: never less than 36px with a mouse and
  44px on touch, whatever size shadcn gives it.
- What a page needs and `ui/` doesn't have becomes a `ui/` component first, named for what it is, never
  a general layout box (`Box`, `Stack`, `Text`).
- A shadcn block becomes a `ui/` component with slots, and Console fills them: `login-01` becomes
  `CardPage`, `sidebar-07` becomes `AppShell`.
- When a second app needs one of these components, it moves to a package shared by both.
- Foundation's pages need these beyond shadcn's own:

| In `ui/` | For |
|---|---|
| `Page` | A page's width, and the space between its sections |
| `PageHeader`, `PageHeaderSkeleton` | A title, which can take focus when given a ref (Agents, after disconnecting the last agent), an optional image before it, an optional line (text, or a part: Wines' shared link) and an optional badge under it, and actions on the right, level with the title, or centred beside the image when there's one; its skeleton, with a place for the image and the line (or the badge) when there are ones, a control tall for a line of controls (Wines' shared link) |
| `DescriptionList`, `DescriptionItem`, `DescriptionLines`, `DescriptionListSkeleton` | A term and its value, muted when it's a placeholder ("Not set"): the home's summary, read-only details; a value of several lines as a list, one each, as a wine's formats; its skeleton. A line above it only with `hasDivider`, as the home's has; read-only details has the separator under the logo instead |
| `ImageFrame` | An image fitted whole inside an 80px square on a muted background, or, when there's none, the initials of its name, or its icon when it's given one instead (a wine's bottle); dimmed under a spinner while busy, a destructive border when invalid; takes the first file dropped on it, and keeps any drop from the browser, which would open the file |
| `ImageField` | A fieldset with a legend, a frame, its actions, and under them a hint with a polite status, or an error with a footer; it can take focus, for when the button that had it goes |
| `FileButton` | A `Button` that opens a hidden file input of the types it accepts, and gives the file picked |
| `CardPage` | A card centred on a plain page, as `main`: an optional header (an icon beside its title, or media in a 40px box beside the title and its line, muted when it's told so: the agent on Connect; the title as the page's `h1`, which can take focus, and a line under it), the content, if any, or a spinner in a card 256px tall while pending, an optional footer of actions side by side, each as wide (Allow and Cancel), and below the card an optional line of fine print, then the small print: the terms' line, then the languages |
| `Consent`, `ConsentQuestion`, `ConsentLine` | What a person is asked to allow: the question in medium weight, and lines under it, muted: Connect |
| `AppShell` | A sidebar with a header, content and footer, a top bar, and the page beside them, all as slots; the sidebar is the `navigation` landmark, and the page `main`. Its nav's parts: `ShellNavLink`, `ShellNavSection` (opens to its links), `ShellNavSubLink` |
| `ShellIdentity`, `ShellIdentityButton`, `ShellMenuIdentity` | A picture, a name and a line under it: as a label, as the button that opens a menu, and at the top of that menu |
| `ShellMenuContent`, `ShellMenuHeading`, `ShellMenuLink`, `ShellMenuExternalLink` | The shell's menus: opening to the right of the sidebar (below it on a phone), a small heading, a link with an icon in a box, and an item opening an address in a new tab, with the external-link icon: the legal texts |
| `Form` | A form with no browser checks, its fields in a `FieldGroup` |
| `FieldActions` | A form's row of buttons, with a polite status beside them: Save, Discard and "Saved" |
| `FormSkeleton` | A label and an input for each field, and a place for an image and its button when there's one: the details' skeleton |
| `NoticeAlert` | A neutral `Alert` with a message and, beside it, a button ("Load the latest"), or a link drawn as one, the app's own through `asChild` (Wines' "Add WhatsApp"), or neither |
| `ConfirmDialog` | shadcn's `AlertDialog` asking one question, with an optional description, a confirm, destructive unless `isDestructive` is off, and a cancel; Escape cancels; lines under its description, its children, each a `ConfirmDialogLine` in the description's style, all describing it (a removal's wines); confirming leaves it open for its owner to close; while pending its confirm waits with a spinner and it can't be cancelled; on closing it waits for its owner's `focusOnClose`, if it has one, and gives focus back to what had it when it opened, if that's still there, unless something else has it by then: leaving with changes, removing the logo, saving before publishing |
| `FailureAlert` | A destructive `Alert` with a message, an optional link after it, and an optional footer under it |
| `CopyableId` | A label, an id's first 8 characters, and a button that copies all of it, saying it's copied for 2 seconds (`useCopied`, shared with `LinkRow`, `CopyableLink` and `CopyableField`) |
| `PageMessage` | `Empty`'s icon, title, description, action and footer; filling the screen as `main` when it's a page of its own; its title the page's `h1` when it's the page's title inside another `main` |
| `BarPage` | A bar across the top, with a brand, what's beside it, muted, and an `action` after it (Sign out), and the page under it as `main`: pages outside the shell |
| `ChoicePage`, `ChoiceList`, `Choice`, `ChoicePageSkeleton` | A narrow page with a title and a line under it, and a list of choices, each a link with media, a title and tags; its skeleton: choosing an account |
| `LogoAvatar` | A square logo, 24, 32, 40 or 64px, or the initials of its name when there's none |
| `NewTabLink` | A link in running text, underlined, opening its address in a new tab: the terms' line |
| `ChoiceLinks` | A row of choices, the current one as text and the others as link buttons: the sign-in page's languages |
| `Announcement` | A message said once, politely, to a screen reader, and not shown: the sign-in countdown |
| `SpinnerStatus` | A polite status region, empty until it shows a spinner and its label: signing you in |

Languages needs these too:

| In `ui/` | For |
|---|---|
| `Checkbox`, `CheckboxOption` | shadcn's `Checkbox`; an option of it, its box and its label as one row a control tall, the label clicking the box: the account's languages |
| `RadioGroup`, `RadioOption` | shadcn's `RadioGroup`, its options one under the other with no gap; an option, its radio and its label as one row a control tall: the main language |

Cellar's pages need these too:

| In `ui/` | For |
|---|---|
| `DataTable`, `DataTableSkeleton` | shadcn's `Table` in a bordered box: its columns, each a header and a cell, the first in medium weight, a cell holding a placeholder ("No name") muted at normal weight, a column muted when it's told so (an agent's Returns to), a column whose header is only for screen readers (an agent's Disconnect), the numbers tabular, an optional media column first under an empty header; given a link for each row, its first column's cell is the link, which covers the whole row, so a click anywhere on it opens the row's page, with one Tab stop a row. Its skeleton: a header and five rows of bars, the media a 40px square, so a row loading is as tall as one loaded. Wines, an import's drafts |
| `ToggleGroup`, `ToggleGroupSkeleton` | shadcn's, single choice: a group named by its label, marking the choice its value names, and telling its owner the choice pressed, never none, so pressing the marked one changes nothing: the status filter. Its skeleton: a bar a control tall |
| `PagedList` | A list shown a page at a time: its count above it, muted, and under it a failure and the way to load more, centred: Wines |
| `Suggestions` | The suggestions under an input, in shadcn's `Popover`, anchored on the element its owner draws: the input is a `combobox` and the suggestions a `listbox`, the first highlighted, with no list while there are none. The arrows move the highlight and Enter or a click picks it, keeping the focus in the input; Escape and leaving close the list, keeping what's typed; while its input is read-only no list shows, until it's typed in again. Not shadcn's `Command`, whose input always says it's expanded and points at a list that isn't there. `Combobox` and `TagInput` |
| `Combobox` | An input typed freely, with `Suggestions` under it. Enter while no list shows, and leaving, go to its owner. The filters and `ComboboxField` |
| `FilterBar`, `FilterBarSkeleton` | A wrapping row of filters, each `Combobox` in it 176px wide. Its skeleton: the status's bar and one per field. Wines |
| `TagInput` | Short texts as removable chips in one input, the chip it's told marked as invalid, with `Suggestions` under the chips' box: grapes. It gives a suggestion picked as a text, and what's typed on Enter while no list shows, before a comma (with what's after it), and on leaving it, and asks to remove the last chip on Backspace when nothing is typed; when full, its input takes no text but keeps focus |
| `LanguageSwitch` | A field's languages as a `ToggleGroup`, small and joined, a control tall, each showing its code, "PT", "EN", and named by its label, which its owner gives: a dot after the code marks a language that holds text, a destructive one, with the code destructive too, a language with an error. A wine's name, notes and each format's label |
| `FieldLabelRow`, `FieldControlRow` | In `field.tsx`, Console's own: a field's label with something at the end of its line, or its control with something after it, the control taking the rest; what's beside it, as `LanguageSwitch`, sits by the label, or after the control when the label is hidden from sight, as a format's label |
| `RepeatedRows`, `RepeatedRow`, `RepeatedRowField` | A list of rows, and an "Add" under them, disabled with a hint beside it at a limit; each row its fields, wrapping on a narrow screen, and a Remove icon button; each field narrow, medium or wide: formats |
| `Select` | shadcn's, its trigger as wide as its field and a control tall: a format's size |
| `Thumbnail` | An image fitted whole in a 40 or 64px square on a muted background, or an icon when there's none or it doesn't load: a wine's photo |
| `DropZone` | A dashed area that takes the files dropped on it, with a `FileButton` inside |
| `FileRow` | A bordered row: a file's icon, its name, a link opening the file in a new tab when it has one, a line under it, and its actions, or a spinner in their place while busy; a destructive border when invalid: a wine's technical sheet |
| `FileField` | A fieldset with a legend, its file (a `FileRow`, a `FileButton` or "Not set"), and under it an optional hint with a polite status, or an error with a footer; it takes the first file dropped on it, keeps any drop from the browser, and can take focus, as `ImageField` does |
| `FieldColumns` | Fields side by side in two columns from `md` up, one under the other below it: a wine's photo and sheet |
| `LinkRow` | A bordered row: a name, its address under it without the scheme, and, given their labels, Copy, which says it's copied for 2 seconds, and Open, in a new tab; under them an optional notice, an `Alert` with its message and an optional action under it: Shared link's product lines |
| `ModuleCard`, `ModuleCardSkeleton` | A card with a module's name, as a heading, with its icon, a line of figures, or a bar while they load, an optional line in its body, muted (Cellar's shared link), a link, and an optional action beside its name: the home's. Its skeleton: a bar each for the name, the figures, the line and the link |
| `CopyableLink` | An address in a line of text, without the scheme, muted, then Copy and Open (a new tab) as small ghost icon buttons named by their labels, Copy named as copied for 2 seconds: the shared link under Wines' title and on Cellar's card |
| `TextLink` | A link in a line of text, underlined, in the same tab, the app's own link through its child: "Set the shared link…" |

Agents needs this too:

| In `ui/` | For |
|---|---|
| `CopyableField` | A label and a read-only input holding a value, with Copy at its end, which says it's copied for 2 seconds: lume's MCP address, when no agent is connected |

## How a page is cut into parts

| Becomes its own component | Example |
|---|---|
| A part with its own states or logic | `LogoField`: none, uploading, too large, removing |
| A named section of the page, even with no logic | `AccountSummary`, on the home |
| A part used in two places | `AccountLogo`: the shell, the home, choosing an account |

| Stays inside the page | Example |
|---|---|
| Markup with no name of its own: a heading, a wrapper, a row of buttons | The details page's title and description |
| A field the form pattern already gives | `TextField name="name"` |

## Where a component lives

As close to its uses as it can; it moves only when a second use needs it to.

| Used by | Lives in | Example |
|---|---|---|
| One feature's pages | That feature's `components/` | `LogoField` |
| Other features or the shell, knowing lume's data | The feature that owns the data, exported from its `index.ts` | `AccountLogo`, owned by `account`, used by `app/shell` |
| Any page, knowing nothing of lume's data | `ui/` | A button, a field, a dialog, `ImageFrame` |
| Every feature, as machinery | `platform/` | `FormAlert`, `Reference`, `TextField` |

`platform/document/` sets `data-pointer` on `<html>` when Console opens and whenever it changes:
`touch` when `matchMedia('(pointer: coarse)')` matches, `mouse` otherwise. `--control-height` reads
it.

There's no `shared/` or `common/` folder: every component has an owner.
