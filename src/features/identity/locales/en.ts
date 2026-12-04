import type { pt } from "./pt";

export const en = {
  signInPage: "Sign in",
  signInTitle: "Sign in to lume",
  signInHint: "We'll email you a link to sign in, with no password.",
  email: "Email",
  emailPlaceholder: "name@example.com",
  emailMe: "Email me a link",
  sessionEnded: "Your session ended. Sign in again.",
  checkTitle: "Check your email",
  checkBody: "We sent a sign-in link to {{email}}. It works for 15 minutes.",
  sendAgain: "Send again",
  sendAgainIn_one: "Send again in {{count}} second",
  sendAgainIn_other: "Send again in {{count}} seconds",
  otherEmail: "Use a different email",
  linkRequestFailed: "Couldn't send the link. Try again.",
  "identity.email.unknown": "No account uses this email. Check it, or ask whoever invited you.",
  "identity.link.too_soon": "Wait a minute before asking for another link.",
  "identity.link.invalid": "This link no longer works",
} satisfies Record<keyof typeof pt, string>;
