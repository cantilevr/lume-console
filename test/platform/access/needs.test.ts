import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { accountQuery } from "@/platform/access/account-query";
import { needs, needsModule, NoAccess, ProductOff } from "@/platform/access/needs";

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

describe("needsModule", () => {
  it("lets a route open when the product is on and its list permission is held", async () => {
    // given
    const { queryClient, account } = withAccount(
      anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] }),
    );

    // when
    const check = needsModule(queryClient, account.id, "cellar");

    // then
    await expect(check).resolves.toBeUndefined();
  });

  it("refuses with ProductOff, naming the product, while the product is off", async () => {
    // given
    const { queryClient, account } = withAccount(
      anAccount({ products: ["menu"], permissions: ["cellar:wines:list"] }),
    );

    // when
    const check = needsModule(queryClient, account.id, "cellar");

    // then
    await expect(check).rejects.toEqual(expect.objectContaining({ product: "cellar" }));
    await expect(check).rejects.toBeInstanceOf(ProductOff);
  });

  it("refuses with NoAccess when the product is on but its list permission isn't held", async () => {
    // given
    const { queryClient, account } = withAccount(
      anAccount({ products: ["cellar"], permissions: ["cellar:wines:add"] }),
    );

    // when
    const check = needsModule(queryClient, account.id, "cellar");

    // then
    await expect(check).rejects.toBeInstanceOf(NoAccess);
  });

  it("refuses with NoAccess for a product that's on but has no module yet", async () => {
    // given
    const { queryClient, account } = withAccount(anAccount({ products: ["menu"] }));

    // when
    const check = needsModule(queryClient, account.id, "menu");

    // then
    await expect(check).rejects.toBeInstanceOf(NoAccess);
  });
});
