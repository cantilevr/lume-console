import { expect, test } from "@playwright/test";
import { changeLanguages } from "./support/account.ts";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL } from "./support/services.ts";
import { addWine, publishWine } from "./support/wines.ts";

test.describe("Languages", () => {
  test("adds English, which shows beside Português after a reload", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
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

  test("removes English, saying first the published wine named only in it goes back to drafts, which it then does", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    await changeLanguages(page, owner.accountId, ["pt", "en"]);
    const wine = await addWine(page, owner.accountId, {
      producer: "Quinta do Crasto",
      name: { en: "Reserve" },
      vintage: 2019,
      alcohol: 145,
      offers: [{ price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 }],
    });
    await publishWine(page, owner.accountId, wine);
    await page.goto(`/accounts/${owner.accountId}/settings/languages`);

    // when
    await page.getByRole("checkbox", { name: "English" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Remove English?" });
    await expect(
      dialog.getByText("1 published wine is named only in English and goes back to drafts."),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    // then
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);
    const row = page.getByRole("row").filter({ hasText: "Quinta do Crasto" });
    await expect(async () => {
      await page.reload();
      await expect(row.getByText("Draft", { exact: true })).toBeVisible({ timeout: 1_000 });
    }).toPass();
  });
});
