import { anAccount, aPageOf } from "@test/builders/account";
import { anOwner, anOwnerWithout, aPerson } from "@test/builders/people";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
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
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Details"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/details`),
    );
    await waitFor(() => expect(sidebarLink("Details").dataset.active).toBe("true"));
    expect(sidebarLink("Home").dataset.active).toBe("false");
  });

  it("opens Shared link from Settings, between Details and Languages, and marks it as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Shared link"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/shared-link`),
    );
    await waitFor(() => expect(sidebarLink("Shared link").dataset.active).toBe("true"));
    expect(sidebarLink("Details").compareDocumentPosition(sidebarLink("Shared link"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(sidebarLink("Shared link").compareDocumentPosition(sidebarLink("Languages"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("opens Languages from Settings, after Details, and marks it as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Languages"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/languages`),
    );
    await waitFor(() => expect(sidebarLink("Languages").dataset.active).toBe("true"));
    expect(sidebarLink("Details").dataset.active).toBe("false");
    expect(sidebarLink("Details").compareDocumentPosition(sidebarLink("Languages"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("opens Agents from Settings, after Languages, and marks it as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/identity/agents`, []));
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Agents"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/agents`),
    );
    await waitFor(() => expect(sidebarLink("Agents").dataset.active).toBe("true"));
    expect(sidebarLink("Languages").compareDocumentPosition(sidebarLink("Agents"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("has no Agents without identity:agents:list", async () => {
    // given
    const person = anOwnerWithout(["identity:agents:list"]);
    const [account] = person.accounts;

    // when
    renderRoute(`/accounts/${account.id}`, { as: person });

    // then
    await screen.findAllByRole("link", { name: "Languages" });
    expect(screen.queryByRole("link", { name: "Agents" })).toBeNull();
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

  it("keeps Wines marked as where you are on Add a wine", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/new`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Add a wine" })).toBeDefined();
    expect(sidebarLink("Wines").dataset.active).toBe("true");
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
