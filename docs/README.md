# lume-console docs

What concerns only Console. What concerns more than one repo is in `lume-backlog`; what Console does,
and in which order, is in its Console document.

| Doc | Holds |
|---|---|
| [Conventions](conventions.md) | The tools, the rules lint enforces, CI and deploys |
| Patterns, under `patterns/` | How every page behaves |
| Pages, under `pages/`, one file each | Its address, what it shows, the calls it makes, its states and who owns each, its text in Portuguese and English, and, until its milestone lands, a link to its design in `lume-designs` |

## Patterns

| Pattern | Covers |
|---|---|
| [Features](patterns/features.md) | How the code is laid out: `app/`, `platform/`, a folder per module, file names, what may use what, how parts are cut and where they live |
| [Routing](patterns/routing.md) | The addresses, where `/` sends you, and what each route makes sure of first |
| [Shell](patterns/shell.md) | What stays on screen around every page in an account |
| [Access](patterns/access.md) | Permissions and products on screen: modules, hidden actions, read-only pages, no access |
| [Data](patterns/data.md) | Where state lives, one hook per use case, the cache, loading, versions |
| [Forms](patterns/forms.md) | Checking fields, saving, refusals, leaving with changes |
| [Errors](patterns/errors.md) | Where each failure shows, the reference, Sentry |
| [Language](patterns/language.md) | Which language is in effect, i18next, formats, the text for each code |
| [Accessibility](patterns/accessibility.md) | What shadcn gives, and the four rules `platform` adds |
| [Live updates](patterns/live.md) | The account's stream: what a message refetches, reconnecting, a form edited elsewhere |
| [Testing](patterns/testing.md) | What each kind of test owns, and the rules that keep them few |

## Pages

| Page | Address |
|---|---|
| [Sign in](pages/sign-in.md) | `/sign-in` |
| [Connect an agent](pages/connect.md) | `/connect` |
| [Choose an account](pages/choose-account.md) | `/accounts` |
| [No account](pages/no-account.md) | `/`, when you're in none |
| [Home](pages/home.md) | `/accounts/{accountId}` |
| [Details](pages/details.md) | `/accounts/{accountId}/settings/details` |
| [Shared link](pages/shared-link.md) | `/accounts/{accountId}/settings/shared-link` |
| [Languages](pages/languages.md) | `/accounts/{accountId}/settings/languages` |
| [Agents](pages/agents.md) | `/accounts/{accountId}/settings/agents` |
| [Wines](pages/wines.md) | `/accounts/{accountId}/cellar/wines` |
| [Add a wine](pages/add-wine.md) | `/accounts/{accountId}/cellar/wines/new` |
| [A wine](pages/wine.md) | `/accounts/{accountId}/cellar/wines/{wineId}` |
| [Import](pages/new-import.md) | `/accounts/{accountId}/cellar/imports/new` |
| [An import](pages/import.md) | `/accounts/{accountId}/cellar/imports/{importId}` |

The designs of pages not built yet are in one place, `Console designs`, built from `lume-designs`:
https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs. A page doc links to each of its states, as
`#<state>`. Once the milestone that builds a page lands, its designs and the links to them are
deleted, and the page itself is the reference.
