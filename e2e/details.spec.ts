import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl, filesUrl } from "./support/services.ts";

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

  test("changes the logo, which the home then shows from storage", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}`);
    await page.getByRole("link", { name: "Edit details" }).click();
    const logo = page.getByRole("group", { name: "Logo" });

    // when
    await logo.locator("input[type=file]").setInputFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: Buffer.from(onePixelPng, "base64"),
    });
    await expect(logo.getByText("Saved", { exact: true })).toBeVisible();
    await page.goto(`/accounts/${owner.accountId}`);

    // then
    const shown = page.getByRole("main").locator("img").first();
    await expect(shown).toHaveAttribute("src", new RegExp(`^${filesUrl}/`));
    await expect
      .poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(1);
  });
});

const onePixelPng =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPgPAAEDAQAIicLsAAAAAElFTkSuQmCC";
