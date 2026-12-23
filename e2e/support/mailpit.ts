import { expect } from "@playwright/test";
import { MAILPIT_URL } from "./services.ts";

type Search = { messages: { ID: string }[] };
type Message = { Text: string };

export async function signInLinkFor(email: string): Promise<string> {
  let id = "";
  await expect
    .poll(
      async () => {
        const search = await get<Search>(
          `/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
        );
        id = search.messages[0]?.ID ?? "";
        return id;
      },
      { message: `no email reached ${email}`, timeout: 15_000 },
    )
    .not.toBe("");

  const { Text } = await get<Message>(`/api/v1/message/${id}`);
  const link = /\S+#token=\S+/.exec(Text)?.[0];
  if (!link) throw new Error(`the email to ${email} has no sign-in link`);
  return link;
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${MAILPIT_URL}${path}`);
  if (!response.ok) throw new Error(`Mailpit answered ${response.status} to ${path}`);
  return (await response.json()) as T;
}
