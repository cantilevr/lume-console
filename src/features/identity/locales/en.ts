import type { pt } from "./pt";

export const en = {
  "identity.email.unknown": "No account uses this email. Check it, or ask whoever invited you.",
  "identity.link.too_soon": "Wait a minute before asking for another link.",
  "identity.link.invalid": "This link no longer works",
} satisfies Record<keyof typeof pt, string>;
