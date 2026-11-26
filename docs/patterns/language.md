# Language

Console is in Portuguese and English.

| Moment | Language |
|---|---|
| Not signed in | Your choice on the sign-in page, kept in `localStorage`; otherwise Portuguese if the browser prefers any `pt`; otherwise English |
| Signed in | Your language, from `GET /identity/me`. It wins over the sign-in page's choice, and signing in doesn't change it |
| You change it in your menu | The pages switch at once and Change my language is sent; its answer replaces you in the cache. If it fails, the pages switch back, with a toast |

`<html lang>` follows the language in effect, as `pt-PT` or `en-GB`. Signing out keeps your language for
the sign-in page.

## i18next

| Part | How |
|---|---|
| Libraries | `i18next`, `react-i18next`, and `i18next-browser-languagedetector` for before sign-in |
| Namespaces | One per feature, `identity`, `account`; `shell` for `app/shell`; and `platform` for the machinery's codes and the words that aren't translated (lume, WhatsApp, each product's name by its key: `cellar` is Cellar, `menu` is Menu) |
| Files | `features/<module>/locales/pt.ts` and `en.ts`, and `app/shell/locales/`, bundled. Keys are flat, with `keySeparator: false`, so a code is a key as written. `en.ts` is checked against `pt.ts`, so a key missing in either fails the type check |
| Typed keys | i18next's `CustomTypeOptions`, from the Portuguese files |
| In a page | `const { t } = useTranslation('identity')`, then `t('checkBody', { email })` |
| Values, plurals | `{{email}}`; `_one` and `_other` |
| Dates and numbers | i18next's `Intl` formatting, as `pt-PT` or `en-GB`: 26/11/2026, the 24-hour clock |
| Codes | `textFor(error)`, with the code's `params`: `account.name.too_long` with `{max: 80}` reads "Up to 80 characters." |
| Changing | `i18next.changeLanguage(me.language)` after sign-in and on every change |

```ts
// features/identity/locales/pt.ts
export const pt = {
  checkTitle: 'Veja o seu email',
  checkBody: 'Enviámos um link de entrada para {{email}}. Funciona durante 15 minutos.',
}

// features/identity/locales/en.ts
export const en = {
  checkTitle: 'Check your email',
  checkBody: 'We sent a sign-in link to {{email}}. It works for 15 minutes.',
} satisfies Record<keyof typeof pt, string>
```

Every page doc lists its text in both languages, and its feature's `locales/` matches it.

| Text | English | Portuguese |
|---|---|---|
| Language | Language | Idioma |
| Couldn't change it | Couldn't change the language. Try again. | Não foi possível mudar o idioma. Tente de novo. |

Portuguese text never puts an article before a name it doesn't know: an account's name can be
feminine or masculine, so it's "de {{account}}", "em {{account}}", never "da" or "na".
