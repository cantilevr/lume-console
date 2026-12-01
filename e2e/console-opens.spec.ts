import { expect, test } from "@playwright/test";

test.describe("Console", () => {
  test("opens without an error", async ({ page }) => {
    // given
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    // when
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // then
    expect(errors).toEqual([]);
  });
});
