import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAgent } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function sidebarLink(name: string) {
  return screen
    .queryAllByRole("link", { name })
    .find((link) => link.dataset.sidebar?.startsWith("menu"));
}

describe("Agents", () => {
  it("lists the account's agents under its title and hint, in Settings", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/identity/agents`, [anAgent()]));

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Agents" })).toBeDefined();
    expect(
      screen.getByText("AI agents that work in this account as whoever connected them."),
    ).toBeDefined();
    expect(within(screen.getByRole("table")).getByRole("cell", { name: "Claude" })).toBeDefined();
    expect(sidebarLink("Agents")?.dataset.active).toBe("true");
    await waitFor(() => expect(document.title).toBe("Agents · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("says how to connect one when there are none, with no table", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/identity/agents`, []));

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "No agents connected" })).toBeDefined();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows its skeleton while the agents load", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    const agents = answerOnRelease("get", `/accounts/${account.id}/identity/agents`, []);
    api.use(agents.handler);

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });

    // then
    const main = await screen.findByRole("main");
    await waitFor(() => expect(main.querySelector("[data-slot=data-table]")).not.toBeNull());
    expect(within(main).queryByRole("heading", { name: "Agents" })).toBeNull();
    agents.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Agents" })).toBeDefined();
  });

  it("shows Agents in Settings after Languages", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    await screen.findAllByRole("link", { name: "Home" });
    const languages = sidebarLink("Languages");
    const agents = sidebarLink("Agents");
    if (!languages || !agents) throw new Error("Settings has Languages and Agents");
    expect(languages.compareDocumentPosition(agents)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("says No access without identity:agents:list, calling nothing, and Settings has no Agents", async () => {
    // given
    const person = anOwnerWithout(["identity:agents:list"]);
    const [account] = person.accounts;

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: person });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
    expect(sidebarLink("Languages")).toBeDefined();
    expect(sidebarLink("Agents")).toBeUndefined();
  });
});
