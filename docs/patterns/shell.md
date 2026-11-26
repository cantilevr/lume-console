# Shell

What stays on screen around every page in an account: `AppShell`, `lume-ui`'s component from shadcn's
`sidebar-07` block, with Console's content in its slots. Pages
outside an account (`/sign-in`, `/accounts`, the page for a person in no account) have no shell.

| Part | Holds |
|---|---|
| The account, at the top | Its logo and name, with its products below. With more than one account, it opens a menu of them, the current one ticked, and "All accounts", which goes to `/accounts`. With one, it's only a label |
| Home | The link to the home |
| Products | One entry per product the account has on and that has a module you may use (see `access.md`). Not drawn while there's none, which is all of Foundation |
| Settings | Opens to the account's settings: Details, for now |
| You, at the bottom | Your name and email. It opens a menu with your language, ticked, and Sign out |
| The top bar | The button that collapses the sidebar, and where you are, as a breadcrumb |

- The sidebar is open on a laptop and starts collapsed to its icons on a tablet; you can open or
  close it, and the choice is kept, as shadcn's sidebar does.
- Choosing a language switches the pages at once and saves it to you (see `language.md`).
- Signing out sends `DELETE /identity/sessions/current`, clears the cache and goes to `/sign-in`.

Design: [the shell](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#account-menu),
[your menu](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#person-menu).
