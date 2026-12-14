import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl } from "./support/services.ts";

test.describe("Languages", () => {
  test("adds English, which shows beside Português after a reload", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}`);
    await page.goto(`/accounts/${owner.accountId}/settings/languages`);

    // when
    await page.getByRole("checkbox", { name: "English" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();

    // then
    await expect(page.getByRole("checkbox", { name: "Português" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "English" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "Português" })).toBeChecked();
  });
});
