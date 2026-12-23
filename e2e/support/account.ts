import { randomUUID } from "node:crypto";
import type { AccountResponse, ChangeLanguagesRequest, Language } from "@cantilevr/lume-api-client";
import { expect, type Page } from "@playwright/test";
import { CONSOLE_URL } from "./services.ts";

export async function changeLanguages(
  page: Page,
  accountId: string,
  languages: Language[],
): Promise<AccountResponse> {
  const account = await page.request.get(`${CONSOLE_URL}/api/accounts/${accountId}`);
  expect(account.status()).toBe(200);
  const { version } = (await account.json()) as AccountResponse;

  const response = await page.request.put(`${CONSOLE_URL}/api/accounts/${accountId}/languages`, {
    headers: { "Idempotency-Key": randomUUID() },
    data: { languages, version } satisfies ChangeLanguagesRequest,
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as AccountResponse;
}
