import { expect, test } from "@playwright/test";

test.describe("Console", () => {
  test("opens without an error", async ({ page }) => {
    // given
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.route("**/api/**", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/problem+json",
        body: JSON.stringify({ type: "about:blank", status: 401, code: "auth.required" }),
      }),
    );

    // when
    await page.goto("/");

    // then
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.waitForLoadState("networkidle");
    expect(errors.filter((error) => !/status of 401/.test(error))).toEqual([]);
  });
});
