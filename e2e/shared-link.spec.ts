import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL } from "./support/services.ts";

test.describe("Shared link", () => {
  test("claims an address, which is still there after a reload", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    const address = `e2e-${crypto.randomUUID().slice(0, 8)}`;
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const sidebar = page
      .getByRole("navigation")
      .filter({ has: page.getByRole("link", { name: "Home" }) });
    await sidebar.getByRole("link", { name: "Shared link" }).click();

    // when
    await page.getByLabel("Address").fill(address);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();

    // then
    await expect(page.getByLabel("Address")).toHaveValue(address);
  });
});
