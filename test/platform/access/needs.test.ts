import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { accountQuery } from "@/platform/access/account-query";
import { needs, NoAccess } from "@/platform/access/needs";

function withAccount(account = anAccount()) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(accountQuery(account.id).queryKey, account);
  return { queryClient, account };
}

describe("needs", () => {
  it("lets a route open when the account gives the permission", async () => {
    // given
    const { queryClient, account } = withAccount(
      anAccount({ permissions: ["account:accounts:view"] }),
    );

    // when
    const check = needs(queryClient, account.id, "account:accounts:view");

    // then
    await expect(check).resolves.toBeUndefined();
  });

  it("refuses with NoAccess when it doesn't", async () => {
    // given
    const { queryClient, account } = withAccount(anAccount({ permissions: [] }));

    // when
    const check = needs(queryClient, account.id, "account:accounts:view");

    // then
    await expect(check).rejects.toBeInstanceOf(NoAccess);
  });

  it("lets a route open for a permission held outside any account", async () => {
    // given
    const { queryClient, account } = withAccount(anAccount({ permissions: [] }));

    // when
    const check = needs(queryClient, account.id, "identity:me:view");

    // then
    await expect(check).resolves.toBeUndefined();
  });
});
