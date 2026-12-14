import { randomUUID } from "node:crypto";
import type { AddWineRequest, VersionRequest, WineResponse } from "@cantilevr/lume-api-client";
import { expect, type Page } from "@playwright/test";
import { consoleUrl } from "./services.ts";

export async function addWine(
  page: Page,
  accountId: string,
  wine: Partial<AddWineRequest> = {},
): Promise<WineResponse> {
  const response = await page.request.post(`${consoleUrl}/api/accounts/${accountId}/cellar/wines`, {
    headers: { "Idempotency-Key": randomUUID() },
    data: { grapes: [], offers: [], ...wine },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as WineResponse;
}

/** Publishes the wine through the API, as its page's Publish does. */
export async function publishWine(
  page: Page,
  accountId: string,
  wine: WineResponse,
): Promise<WineResponse> {
  const response = await page.request.put(
    `${consoleUrl}/api/accounts/${accountId}/cellar/wines/${wine.id}/published`,
    {
      headers: { "Idempotency-Key": randomUUID() },
      data: { version: wine.version } satisfies VersionRequest,
    },
  );
  expect(response.status()).toBe(200);
  return (await response.json()) as WineResponse;
}
