import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { ADMIN_KEY, API_URL } from "./services.ts";

const run = promisify(execFile);

export type Owner = { email: string; accountId: string };

export function aFreshEmail(): string {
  return `owner-${randomUUID()}@lume.test`;
}

export async function inviteOwner(email = aFreshEmail()): Promise<Owner> {
  const { stdout } = await run(
    "pnpm",
    [
      "exec",
      "lume",
      "invite",
      "--json",
      "--email",
      email,
      "--owner-name",
      "Ana Ferreira",
      "--language",
      "en",
      "--account-name",
      "Casa Ferreira",
      "--products",
      "cellar,menu",
    ],
    { env: { ...process.env, LUME_API_URL: API_URL, LUME_API_KEY: ADMIN_KEY } },
  );

  const { account } = JSON.parse(stdout) as { account: string };
  return { email, accountId: account };
}
