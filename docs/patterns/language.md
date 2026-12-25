# Language

Console is in Portuguese and English. This is your language, Console's; the account's own languages,
which its content is written in, are its settings' (see `pages/languages.md`).

| Moment | Language |
|---|---|
| Not signed in | Your choice on the sign-in page, kept in `localStorage` as `lume.language`; otherwise the first of the browser's languages, in its order, that's Portuguese or English, in any region; otherwise Portuguese |
| Signed in | Your language, from `GET /identity/me`. It wins over the sign-in page's choice, and signing in doesn't change it. The connect page loads it too, and its languages under the card change it as your menu does |
| You change it in your menu | The pages and the tab's title switch at once, with your language in the cache, and Change my language is sent; its answer replaces you in the cache. If it fails, all of them switch back, with a toast |

`<html lang>` follows the language in effect, as `pt-PT` or `en-GB`. Your choice, and your own language
once signed in, are kept in `localStorage`; the browser's never is, so it's read afresh each time.
Signing out keeps your language for the sign-in page.

## i18next

| Part | How |
|---|---|
| Libraries | `i18next`, `react-i18next`, and `i18next-browser-languagedetector` for before sign-in |
| Namespaces | One per feature, `identity`, `account`, `cellar`, and `listing` (below); `shell` for `app/shell`; and `platform` for the machinery's codes and the words that aren't translated (lume, WhatsApp, PDF, each product's name by its key: `cellar` is Cellar, `menu` is Menu) |
| Files | A feature's words in its `messages/`, `features/<module>/messages/pt.ts` and `en.ts`, and `features/cellar/messages/listing/` for `listing`; the shell's in `app/shell/messages/`; platform's in `platform/i18n/locales/`, bundled; `app/i18n.ts` gathers them and starts i18next with `platform/i18n`'s `startI18n`. Keys are flat, with `keySeparator: false`, so a code is a key as written. `en.ts` is checked against `pt.ts`, so a key missing in either fails the type check |
| Typed keys | i18next's `CustomTypeOptions`, from the Portuguese files, declared in `app/i18n.ts` |
| In a page | `const { t } = useTranslation('identity')`, then `t('checkBody', { email })` |
| Values, plurals | `{{email}}`; `_one` and `_other`, chosen by `pt-PT`'s and `en-GB`'s rules, so 0 is `_other` in Portuguese ("0 vinhos"), where `pt` alone would follow Brazil's ("0 vinho"); `startI18n` points i18next's plural rules at them |
| Dates and numbers | `Intl`, as `pt-PT` or `en-GB`: 26/11/2026, the 24-hour clock, in the browser's time zone. A day goes through `platform/i18n`'s `formattedDate`, and a day with its time, "26/11/2026, 15:05", through `formattedDateTime`: an agent's Connected and Last used. A number built into a value, as a wine's size, goes through `platform/i18n`'s `formattedNumber`: "1,5 l" in Portuguese; a percentage, as a wine's alcohol, through `formattedPercent`, up to one decimal: "14,5%" |
| Codes | `textFor(error)`, with the code's `params`: `account.name.too_long` with `{max: 80}` reads "Up to 80 characters." It looks in the namespace named by the code's first segment, then in `platform`'s (see `errors.md`). `listing`'s codes have no feature of their own, since `listing` has no screens: `features/cellar` declares them in a `listing` namespace of its own, so Menu will declare its own sentences for them when it needs other words |
| Money | Euros, through `Intl.NumberFormat` with `currency: 'EUR'`, `platform/i18n`'s `formattedMoney`: "12,50 €" in Portuguese, "€12.50" in English. A price is typed in euros with the language's decimal separator and sent in cents |
| Changing | `platform/i18n`'s `changeLanguage(me.language)`, in the signed-in layout's loader and on every change. A change then calls `router.invalidate()`, since the routes' `head()` writes the tab's title |

```ts
// features/identity/messages/pt.ts
export const pt = {
  checkTitle: 'Veja o seu email',
  checkBody: 'Enviámos um link de entrada para {{email}}. Funciona durante 15 minutos.',
}

// features/identity/messages/en.ts
export const en = {
  checkTitle: 'Check your email',
  checkBody: 'We sent a sign-in link to {{email}}. It works for 15 minutes.',
} satisfies Record<keyof typeof pt, string>
```

Every page doc lists its text in both languages, and its feature's `messages/` matches it.

| Text | English | Portuguese |
|---|---|---|
| Language | Language | Idioma |
| Couldn't change it, `languageFailed` in `identity` | Couldn't change the language. Try again. | Não foi possível mudar o idioma. Tente de novo. |

Portuguese text never puts an article before a name it doesn't know: an account's name can be
feminine or masculine, so it's "de {{account}}", "em {{account}}", never "da" or "na".
