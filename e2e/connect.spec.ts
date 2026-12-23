import { expect, test } from "@playwright/test";
import {
  AGENT_REDIRECT_URI,
  answerAsTheAgent,
  authorizeUrl,
  registerAgent,
} from "./support/agents.ts";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL } from "./support/services.ts";

test.describe("Connect an agent", () => {
  test("allows a pending authorization, landing on the agent's redirect URI with a code", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const clientId = await registerAgent(page);
    await answerAsTheAgent(page);
    await page.goto(authorizeUrl(clientId, "allowing").url);
    await expect(page.getByText("Test agent wants to work in Casa Ferreira as you.")).toBeVisible();

    // when
    await page.getByRole("button", { name: "Allow" }).click();

    // then
    await expect(page).toHaveURL((url) => url.href.startsWith(`${AGENT_REDIRECT_URI}?`));
    const answered = new URL(page.url()).searchParams;
    expect(answered.get("code")).toBeTruthy();
    expect(answered.get("state")).toBe("allowing");
  });

  test("cancels a pending authorization, landing on the agent's redirect URI denied", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const clientId = await registerAgent(page);
    await answerAsTheAgent(page);
    await page.goto(authorizeUrl(clientId, "cancelling").url);
    await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();

    // when
    await page.getByRole("button", { name: "Cancel" }).click();

    // then
    await expect(page).toHaveURL((url) => url.href.startsWith(`${AGENT_REDIRECT_URI}?`));
    const answered = new URL(page.url()).searchParams;
    expect(answered.get("error")).toBe("access_denied");
    expect(answered.get("code")).toBeNull();
  });
});
