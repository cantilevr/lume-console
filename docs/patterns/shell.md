# Shell

What stays on screen around every page in an account: `AppShell`, `ui/`'s component from shadcn's
`sidebar-07` block, with Console's content in its slots. Pages
outside an account (`/sign-in`, `/accounts`, the page for a person in no account) have no shell.

| Part | Holds |
|---|---|
| The account, at the top | Its logo and name, with its products below. With more than one account, it opens a menu of them, sorted by name as the API gives them, the current one ticked, and "All accounts", which goes to `/accounts`; choosing one opens its home. With one, it's only a label |
| Home | The link to the home |
| Products | One entry per product the account has on and that has a module you may use (see `access.md`). Cellar opens to Wines and, from the Import milestone, Import, each shown with its permission (`cellar:wines:list`, `cellar:imports:start`). An entry stays marked on the pages below it: Wines on Add a wine. Not drawn while there's none |
| Settings | Opens to the account's settings: Details, Shared link, Languages and, with `identity:agents:list`, Agents |
| You, at the bottom | Your name and email. It opens a menu with your language, ticked; lume's Terms of service, Privacy policy and Data processing agreement, each opening its text on lume's site in a new tab, in Console's language (`legalUrl`); and Sign out ([the menu](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shell-person-menu)) |
| The top bar | The button that collapses the sidebar, and where you are, as a breadcrumb: the account's name, linking to its home, then the section, then the page. A page below another shows that one before it, as a link: Cellar › Wines › Add a wine. A wine's page is named by the wine, as its title is: Cellar › Wines › Quinta do Crasto Reserva 2019. A section with no page of its own, Settings or Cellar, isn't a link |

- The sidebar is open on a laptop and starts collapsed to its icons on a touch screen (`data-pointer`
  on `<html>`, see `features.md`); you can open or close it, and the choice is kept in shadcn's
  sidebar cookie, which wins for the seven days it's kept. On a phone the sidebar is a sheet, which
  closes when you move to another page.
- The account route opens the account's stream, which keeps its pages current (see `live.md`).
- The account route loads your accounts with the account, for the account menu; if they don't load,
  the account shows "This account couldn't load", as when the account itself doesn't (`errors.md`).
- The top bar reads where you are from each route's `staticData.place` (`app/shell/place.ts`): its
  section, if any, the page it's below, if any (`parent`), and its page. A section shows its name
  from `shell`'s keys, or, for a product, `platform`'s product names. Where a route has a section but no page, as `/cellar` showing Product off or No
  access before it can go to Wines, the section is where you are.
- Choosing a language switches the pages at once and saves it to you (see `language.md`):
  `identity`'s `useChangeMyLanguage`, which also switches back and shows the toast when it fails. Choosing
  the language you already have, or one while another is still being saved, sends nothing; a 401
  switches back and ends the session, with no toast.
- Signing out sends `DELETE /identity/sessions/current`; once it answers, or answers 401, it clears the
  cache, Sentry's user and the last account, and goes to `/sign-in`. `identity`'s `useSignOut` sends it
  and clears the cache and Sentry's user; `features/account`'s `useSignOutAndLeave` wraps it, forgets
  the last account and goes to `/sign-in`, for the person menu, the bar outside the shell and No
  account alike. Its mutation carries
  `meta: { endsSession: true }`, which the 401 handler leaves alone, so no "Your session ended" shows.
  With no answer or a 5xx you're still signed in: you stay where you are, with the toast "Couldn't
  sign you out. Try again." (`identity`'s `signOutFailed`).
- Below lume-tokens' `breakpoint.md`, 768px wide (a phone), the sidebar is shadcn's sheet, named
  "Menu" (`menu`), the navigation landmark as on a laptop. The designs cover only a laptop and a
  landscape tablet; the phone isn't designed yet.
- Where there's no logo, an account shows its initials: the first letters of its name's first and last
  words, Casa Ferreira as CF, Adega do Porto as AP. You show yours the same way, from your name.

| Key, in `shell` | English | Portuguese |
|---|---|---|
| `home` | Home | Início |
| `settings` | Settings | Definições |
| `details` | Details | Detalhes |
| `sharedLink` | Shared link | Link partilhado |
| `languages` | Languages | Idiomas |
| `agents` | Agents | Agentes |
| `wines` | Wines | Vinhos |
| `import` | Import | Importar |
| `yourAccounts` | Your accounts | As suas contas |
| `allAccounts` | All accounts | Todas as contas |
| `language` | Language | Idioma |
| `signOut` | Sign out | Terminar sessão |
| `terms` | Terms of service | Termos de serviço |
| `privacy` | Privacy policy | Política de privacidade |
| `dataProcessingAgreement` | Data processing agreement | Acordo de tratamento de dados |
| `toggleSidebar` | Show or hide the menu | Mostrar ou esconder o menu |
| `menu`, the sidebar's name on a phone | Menu | Menu |
| `signOutFailed`, in `identity` | Couldn't sign you out. Try again. | Não foi possível terminar a sessão. Tente de novo. |

"Português" and "English" are each written in its own language, in both.

