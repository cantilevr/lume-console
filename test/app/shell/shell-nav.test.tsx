import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount, aPageOf } from "../../builders/account";
import { anOwner, aPerson } from "../../builders/people";
import { answerWineCounts } from "../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function sidebarLink(name: string) {
  return screen
    .getAllByRole("link", { name })
    .find((link) => link.dataset.sidebar?.startsWith("menu")) as HTMLElement;
}

describe("The sidebar's links", () => {
  it("marks Home as where you are on the home", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id));

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    await screen.findAllByRole("link", { name: "Home" });
    expect(sidebarLink("Home").dataset.active).toBe("true");
    expect(sidebarLink("Details").dataset.active).toBe("false");
  });

  it("opens the details from Settings, and marks them as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id));
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Details"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/details`),
    );
    expect(sidebarLink("Details").dataset.active).toBe("true");
    expect(sidebarLink("Home").dataset.active).toBe("false");
  });

  it("opens Wines from Cellar with Cellar's module, and marks it as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Wines"));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}/cellar/wines`);
    expect(screen.getByRole("button", { name: "Cellar" })).toBeDefined();
    expect(sidebarLink("Wines").dataset.active).toBe("true");
    expect(sidebarLink("Home").dataset.active).toBe("false");
  });

  it.each([
    ["while Cellar is off", anOwner({ products: ["menu"] })],
    ["without cellar:wines:list", aPerson({ accounts: [anAccount({ products: ["cellar"] })] })],
  ])("has no Cellar %s", async (_, person) => {
    // given
    const [account] = person.accounts;

    // when
    renderRoute(`/accounts/${account.id}`, { as: person });

    // then
    await screen.findAllByRole("link", { name: "Home" });
    expect(screen.queryByRole("button", { name: "Cellar" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Wines" })).toBeNull();
  });
});
