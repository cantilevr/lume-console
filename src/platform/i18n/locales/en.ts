import type { pt } from "./pt";

export const en = {
  noSentence: "This couldn't be done.",
  consoleBug: "Something went wrong. Try again, and if it keeps happening, send us the reference.",
  "account.account.not_found": "You don't have access to this account.",
  "auth.required": "Your session ended. Sign in again.",
  "access.denied": "You can no longer do this.",
  "product.off": "This product isn't on for this account.",
  "conflict.stale": "This was changed by someone else since you opened it.",
  "command.in_progress": "This is still being saved. Wait a moment and try again.",
  "command.already_done": "This was already saved. Reload to see it.",
  "request.invalid": "Check the fields marked.",
  "server.error":
    "Something went wrong on our side. Try again, and if it keeps happening, send us the reference.",
  "server.unavailable": "lume is restarting. Try again in a minute.",
  "client.api.unreachable": "Couldn't reach lume. Check your connection and try again.",
  "client.api.unexpected":
    "Something went wrong on our side. Try again, and if it keeps happening, send us the reference.",
  "email.required": "Enter your email.",
  "email.too_long": "Up to {{max}} characters.",
  "email.invalid": "Enter a valid email address.",
  "language.required": "Choose Português or English.",
  "language.invalid": "Choose Português or English.",
} satisfies Record<keyof typeof pt, string>;
