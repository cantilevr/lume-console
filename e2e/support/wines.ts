import { randomUUID } from "node:crypto";
import type { AddWineRequest, WineResponse } from "@cantilevr/lume-api-client";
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
