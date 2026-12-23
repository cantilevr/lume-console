import { expect, test } from "@playwright/test";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL } from "./support/services.ts";

test.describe("Inviting an owner", () => {
  test("emails them a link to Console's sign-in page", async () => {
    // given
    const owner = await inviteOwner();

    // when
    const link = await signInLinkFor(owner.email);

    // then
    expect(link).toMatch(new RegExp(`^${CONSOLE_URL}/sign-in#token=[^\\s]+$`));
  });
});
