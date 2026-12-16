# Shared link

`/accounts/{accountId}/settings/shared-link`, in `features/account`: the account's public address,
the name in its public links, such as `cellar.lumeserve.com/quinta-x`. It's the account's, not
Cellar's, so Menu's links will use it too. It needs `account:accounts:view`; changing it needs
`account:address:claim`.

Made of `Page`, `PageHeader`, the form, with `AddressField`, and, once there's an address, each
product's link with Copy and Open.

## Calls

| Call | When |
|---|---|
| `PUT /accounts/{accountId}/address`, `useClaimAddress` | Save |

- The address is `AddressField` (`components/address-field.tsx`): a text field with
  `cellar.lumeserve.com/` before it as a fixed prefix, which also describes it, typed in lowercase as
  you go, the caret kept where it was. Without an address yet (`hasAddress`), its hint is
  `addressNone`; once there's one, `addressHint`. Its rules come from the request's schema: 3 to 40
  letters, digits and single hyphens, not starting or ending with one. Being taken or reserved is the
  API's alone, and shows under the field the same way.
- It carries no version, so it's never stale: claiming states a fact. The form edits what's saved
  and sends it whole (`sends: 'whole'`), as Discard, "Saved" and asking before leaving are every
  form's. The answer is the account, which replaces it in the cache.
- **Changing an address that's already set asks first:** "Change the shared link?", "Links already
  sent with cellar.lumeserve.com/quinta-x stop working, and the old address can be taken by another
  account.", with Change and Cancel. A first address doesn't ask. The field is checked before it
  asks, so an address the schema refuses shows its error without the dialog; Change awaits the save,
  as Languages' Remove does.
- Under the form, once there's a saved address, a line per product that uses it, for each module
  you have (`hasModule`, as the home's cards), Cellar for now: "Cellar", the link without its
  scheme, Copy, which says "Copied" for 2 seconds, and Open, in a new tab: each product's
  `linkLine`, a `LinkRow`, which the route passes in from `app/modules.ts` (see `features.md`).
  Without `account:address:claim`, it's under the values, with no Copy and Open.
- **Without a WhatsApp contact,** the Cellar line says "Buyers can browse, but can't contact you
  until you add your WhatsApp." (`noWhatsappLinkEarly`), with "Add WhatsApp", to Details, or,
  without `account:details:change`, without the button; from the Cart milestone,
  `noWhatsappLink`, which names the cart.
- Settings shows it as "Shared link", after Details.
- The tab's title is "Shared link · Casa Ferreira · lume".

## States

| State | Shows | Owner |
|---|---|---|
| [None yet](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-none) | The empty field, "Choose the address buyers will see." | The page |
| [Set](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link) | The address, and the links | The page |
| [Changing a set one](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-changing) | The dialog | The page |
| [Refused](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-taken) | Under the field: invalid, reserved or taken | The form pattern |
| [Saving, saved, couldn't save](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-saving) | As every form | The form pattern |
| [Without `account:address:claim`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-read-only) | The address and its links as values, or "Not set" | The page |
| [No WhatsApp](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-no-whatsapp) | The Cellar line's warning | `CellarLinkLine` |
| [Cellar off](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#shared-link-cellar-off) | No Cellar line; the address can still be set | The page |

## Text

| Key | English | Portuguese |
|---|---|---|
| `sharedLink` | Shared link | Link partilhado |
| `sharedLinkHint` | The address in your links to buyers and guests. | O endereço nos seus links para compradores e clientes. |
| `address` | Address | Endereço |
| `addressHint` | 3 to 40 letters, digits and hyphens. | 3 a 40 letras, algarismos e hífenes. |
| `addressNone` | Choose the address buyers will see. | Escolha o endereço que os compradores vão ver. |
| `changeAddressTitle` | Change the shared link? | Alterar o link partilhado? |
| `changeAddressBody` | Links already sent with {{oldLink}} stop working, and the old address can be taken by another account. | Os links já enviados com {{oldLink}} deixam de funcionar, e o endereço antigo pode ser usado por outra conta. |
| `changeAddress` | Change | Alterar |
| `copy`, Cellar's | Copy | Copiar |
| `copied`, Cellar's | Copied | Copiado |
| `open`, Cellar's | Open | Abrir |
| `addWhatsapp`, Cellar's | Add WhatsApp | Adicionar WhatsApp |
| `noWhatsappLinkEarly`, Cellar's, before the Cart milestone | Buyers can browse, but can't contact you until you add your WhatsApp. | Os compradores podem ver os vinhos, mas não o podem contactar até adicionar o seu WhatsApp. |
| `noWhatsappLink`, Cellar's | Buyers can browse, but can't contact you or send you a cart until you add your WhatsApp. | Os compradores podem ver os vinhos, mas não o podem contactar nem enviar um carrinho até adicionar o seu WhatsApp. |
| `account.address.invalid` | Use 3 to 40 lowercase letters, digits and single hyphens, not at the start or end. | Use 3 a 40 letras minúsculas, algarismos e hífenes simples, não no início nem no fim. |
| `account.address.reserved` | This address is lume's own. Choose another. | Este endereço é do próprio lume. Escolha outro. |
| `account.address.taken` | Another account has this address. Choose another. | Outra conta tem este endereço. Escolha outro. |
