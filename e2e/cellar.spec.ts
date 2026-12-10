import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl } from "./support/services.ts";

test.describe("Cellar", () => {
  test("opens Wines from the sidebar in a new account", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}`);
    const sidebar = page
      .getByRole("navigation")
      .filter({ has: page.getByRole("link", { name: "Home" }) });

    // when
    await sidebar.getByRole("link", { name: "Wines" }).click();

    // then
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}/cellar/wines`);
    await expect(page.getByRole("heading", { level: 1, name: "Wines" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No wines yet" })).toBeVisible();
  });
});
