import { expect, test } from "@playwright/test";
import {
  AGENT_REDIRECT_URI,
  answerAsTheAgent,
  authorizeUrl,
  exchangeCode,
  mcpStatusWith,
  registerAgent,
} from "./support/agents.ts";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL } from "./support/services.ts";

test.describe("Agents", () => {
  test("lists a connected agent, disconnects it, and its token is refused", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const clientId = await registerAgent(page);
    await answerAsTheAgent(page);
    const authorization = authorizeUrl(clientId, "connecting");
    await page.goto(authorization.url);
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page).toHaveURL((url) => url.href.startsWith(`${AGENT_REDIRECT_URI}?`));
    const code = new URL(page.url()).searchParams.get("code") ?? "";
    const accessToken = await exchangeCode(page, clientId, code, authorization.verifier);
    expect(await mcpStatusWith(page, accessToken)).toBe(200);
    await page.goto(`${CONSOLE_URL}/accounts/${owner.accountId}/settings/agents`);
    await expect(page.getByRole("cell", { name: "Test agent" })).toBeVisible();

    // when
    await page.getByRole("button", { name: "Disconnect" }).click();
    await page
      .getByRole("alertdialog", { name: "Disconnect Test agent?" })
      .getByRole("button", { name: "Disconnect" })
      .click();

    // then
    await expect(page.getByText("Agent disconnected.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "No agents connected" })).toBeVisible();
    expect(await mcpStatusWith(page, accessToken)).toBe(401);
  });
});
