# Accessibility

What every screen does so it works by keyboard and with a screen reader. None of it is a prop at a
call site: shadcn gives the first part, and `platform` the rest, once.

## From shadcn and Radix

- Real buttons, inputs and links.
- Every field's label, description and error tied to it, by `Field`.
- Dialogs that hold focus while open. `ConfirmDialog`, opened without a trigger, gives focus back itself, to what had it when it opened, or, when a save it waited on was refused, to the refused field.
- Menus and the sidebar usable by keyboard.
- Toasts announced as they appear, by `Sonner`.

## From `platform`, once

| Rule | Done by |
|---|---|
| Each page sets the tab's title, its own then the account's then lume: "Sign in · lume", "Your accounts · lume", "Home · Casa Ferreira · lume", "Details · Casa Ferreira · lume", "Page not found · lume" | Each route's `head`, from the page's title, drawn by `app/document-title.tsx`, which draws it again when the language changes. A `head` gives only a title |
| After moving to another page, focus goes to its heading | The root route, on every route change |
| "Saved" and the countdown are announced once, politely, not every second | A polite live region in `FormActions`, `LogoField` and `PhotoField` (through `ImageField`), `SheetField` (through `FileField`) and the sign-in page |
| Animations stop when the system asks for reduced motion | `motion-safe:` on every animation |

The `axe` check in each page's test catches any of this breaking (see `testing.md`). Contrast to WCAG
AA everywhere, screen-reader passes and a "skip to content" link are not done.
