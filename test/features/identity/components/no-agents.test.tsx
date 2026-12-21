import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { anOwner } from "../../../builders/people";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function openWithNone() {
  const owner = anOwner();
  const [account] = owner.accounts;
  api.use(answer("get", `/accounts/${account.id}/identity/agents`, []));
  renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });
  return screen.findByRole("textbox", { name: "lume's address for agents" });
}

describe("NoAgents", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("says how to connect an agent", async () => {
    // when
    await openWithNone();

    // then
    expect(screen.getByRole("heading", { name: "No agents connected" })).toBeDefined();
    expect(
      screen.getByText("Add lume to your agent, then allow it here when it asks."),
    ).toBeDefined();
  });

  it("shows lume's MCP address, the API's with /mcp after it, read-only", async () => {
    // given
    vi.stubEnv("VITE_API_URL", "https://api.lumeserve.com");

    // when
    const field = await openWithNone();

    // then
    expect((field as HTMLInputElement).value).toBe("https://api.lumeserve.com/mcp");
    expect((field as HTMLInputElement).readOnly).toBe(true);
  });

  it("copies the address, and says it's copied", async () => {
    // given
    vi.stubEnv("VITE_API_URL", "https://api.lumeserve.com");
    const user = userEvent.setup();
    await openWithNone();

    // when
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // then
    expect(await navigator.clipboard.readText()).toBe("https://api.lumeserve.com/mcp");
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });
});
