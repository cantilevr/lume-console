import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl } from "./support/services.ts";

test.describe("Cellar", () => {
  test("opens from the sidebar in an account with Cellar on", async ({ page }) => {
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
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}/cellar`);
    const where = page.getByRole("navigation", { name: "breadcrumb" });
    await expect(where.getByText("Cellar")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Cellar isn't on" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No access" })).toHaveCount(0);
  });
});
