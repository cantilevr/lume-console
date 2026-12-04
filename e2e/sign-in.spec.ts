import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { consoleUrl } from "./support/services.ts";

test.describe("Signing in", () => {
  test("signs you in from the email's link", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    const link = await signInLinkFor(owner.email);

    // when
    await page.goto(link);

    // then
    await expect(page).toHaveURL(`${consoleUrl}/accounts/${owner.accountId}`);
    const me = await page.request.get("/api/identity/me");
    expect(me.status()).toBe(200);
    expect(await me.json()).toMatchObject({ email: owner.email });
  });
});
