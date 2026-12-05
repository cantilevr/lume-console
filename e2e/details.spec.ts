import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl } from "./support/services.ts";

test.describe("Details", () => {
  test("changes the name and WhatsApp, which then show on the home", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}`);
    await page.getByRole("link", { name: "Edit details" }).click();

    // when
    await page.getByLabel("Name").fill("Adega Ferreira");
    await page.getByLabel("WhatsApp").fill("+351 912 345 678");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.goto(`/accounts/${owner.accountId}`);

    // then
    await expect(page.getByRole("heading", { level: 1, name: "Adega Ferreira" })).toBeVisible();
    await expect(page.getByText("+351 912 345 678")).toBeVisible();
  });
});
