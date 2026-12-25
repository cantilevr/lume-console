import { anAccount } from "@test/builders/account";
import { anOwner, anOwnerWithout, aPerson } from "@test/builders/people";
import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { accountQuery } from "@/platform/access/account-query";
import { changeLanguage } from "@/platform/i18n/language";
import { answer, api, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("DocumentTitle", () => {
  it("follows the language on a page that failed, without loading it again", async () => {
    // given
    const account = anAccount({ name: "Casa Ferreira" });
    const { router } = renderRoute(`/accounts/${account.id}/settings/agents`, {
      as: anOwnerWithout(["identity:agents:list"], account),
    });
    await waitFor(() => expect(document.title).toBe("Agents · Casa Ferreira · lume"));
    const loaded = router.state.matches;

    // when
    await act(() => changeLanguage("pt"));

    // then
    expect(document.title).toBe("Agentes · Casa Ferreira · lume");
    expect(router.state.matches).toBe(loaded);
  });

  it("leaves out the page of an account that stopped loading", async () => {
    // given
    const account = anAccount({ name: "Casa Ferreira" });
    const { router, queryClient } = renderRoute(`/accounts/${account.id}/settings/details`, {
      as: aPerson({ accounts: [account] }),
    });
    await waitFor(() => expect(document.title).toBe("Details · Casa Ferreira · lume"));
    api.use(refuse("get", `/accounts/${account.id}`, 403, "access.denied"));
    await act(() => queryClient.invalidateQueries(accountQuery(account.id)));

    // when
    await act(() => router.invalidate());

    // then
    expect(await screen.findByRole("heading", { name: "No access to this account" })).toBeDefined();
    expect(document.title).not.toContain("Details");
  });

  it("leaves out the section you were in when an address in it isn't a page", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira" });
    const [account] = owner.accounts;
    api.use(
      answer("get", `/accounts/${account.id}/cellar/wines`, { items: [], next: null, total: 0 }),
    );
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    await waitFor(() => expect(document.title).toBe("Wines · Casa Ferreira · lume"));

    // when
    act(() => router.history.push(`/accounts/${account.id}/cellar/bogus`));

    // then
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeDefined();
    expect(document.title).not.toContain("Cellar");
  });
});
