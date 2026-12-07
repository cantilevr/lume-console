# Home

`/accounts/{accountId}`, in `features/account`. Foundation's home: the account at a glance. When
Cellar brings the first module, it's replaced by the home of modules and apps, which has a place for
each module the account has on and each app its team uses.

Made of `Page`, `PageHeader` (the logo in its image slot, the name, "Edit details") and
`AccountSummary`, a `DescriptionList`: the WhatsApp contact, formatted as `+351 912 345 678` with
`libphonenumber-js`, and each product on as a `Badge` with its name (see `language.md`).

## Calls

None of its own: it shows the account the route loaded.

## States

| State | Shows | Owner |
|---|---|---|
| As an owner | The logo, the name, "Edit details", the WhatsApp contact and the products on | The page |
| Without `account:details:change` | The same, without "Edit details" | The page |
| Nothing set yet | The initials for the logo, "Not set" for WhatsApp, "No products on yet" | `AccountLogo`, for the initials; `AccountSummary` |
| In one account only | The account at the top of the sidebar is only a label | The shell |

"Edit details" goes to `/accounts/{accountId}/settings/details`. The tab's title is "Home · Casa Ferreira
· lume". While it loads it shows its skeleton,
`HomeSkeleton`, the route's `pendingComponent` (see `data.md`).

## Text

| Key | English | Portuguese |
|---|---|---|
| `home` | Home | Início |
| `editDetails` | Edit details | Editar detalhes |
| `whatsapp` | WhatsApp | WhatsApp |
| `products` | Products | Produtos |
| `notSet` | Not set | Não definido |
| `noProducts` | No products on yet | Ainda sem produtos ativos |
