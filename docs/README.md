# lume-console docs

What concerns only Console. What concerns more than one repo is in `lume-backlog`; what Console does,
and in which order, is in its Console document.

| Doc | Holds |
|---|---|
| [Conventions](conventions.md) | The tools, the rules lint enforces, CI and deploys |
| Patterns, under `patterns/` | How every screen behaves |
| Screens, under `screens/`, one file each | Its address, what it shows, the calls it makes, its states and who owns each, its text in Portuguese and English, and a link to its design in `lume-designs` |

## Patterns

| Pattern | Covers |
|---|---|
| [Features](patterns/features.md) | How the code is laid out: `app/`, `platform/`, a folder per module, and what may use what |
| [Routing](patterns/routing.md) | The addresses, where `/` sends you, and what each route makes sure of first |
| [Shell](patterns/shell.md) | What stays on screen around every page in an account |
| [Access](patterns/access.md) | Permissions and products on screen: modules, hidden actions, read-only pages, no access |
| [Data](patterns/data.md) | Where state lives, one hook per use case, the cache, loading, versions |
| [Forms](patterns/forms.md) | Checking fields, saving, refusals, leaving with changes |
| [Errors](patterns/errors.md) | Where each failure shows, the reference, Sentry |
| [Language](patterns/language.md) | Which language is in effect, i18next, formats, the text for each code |
| [Accessibility](patterns/accessibility.md) | What shadcn gives, and the four rules `platform` adds |
| [Testing](patterns/testing.md) | What each kind of test owns, and the rules that keep them few |

## Screens

| Screen | Address |
|---|---|
| [Sign in](screens/sign-in.md) | `/sign-in` |
| [Choose an account](screens/choose-account.md) | `/accounts` |
| [No account](screens/no-account.md) | `/`, when you're in none |
| [Home](screens/home.md) | `/accounts/{accountId}` |
| [Details](screens/details.md) | `/accounts/{accountId}/settings/details` |

The designs of every screen are one page, `Console designs`, built from `lume-designs`:
https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs. A screen doc links to each of its states, as
`#<state>`.
