import type { AgentResponse } from "@cantilevr/lume-api-client";
import { act, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAgent } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { PENDING_MS } from "@/platform/loading/use-delayed-pending";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, API_URL, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const claude = anAgent({ clientName: "Claude" });
const claudeCode = anAgent({ clientName: "Claude Code", redirectHost: "127.0.0.1" });
const chatgpt = anAgent({ clientName: "ChatGPT", redirectHost: "chatgpt.com" });

function openAgents(agents: AgentResponse[]) {
  const owner = anOwner();
  const [account] = owner.accounts;
  const path = `/accounts/${account.id}/identity/agents`;
  api.use(answer("get", path, agents));
  renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });
  return { user: userEvent.setup(), path };
}

function connected(path: string, agents: AgentResponse[]) {
  const listed = [...agents];
  const sent: { connectionId: string; idempotencyKey: string | null }[] = [];
  api.use(
    http.get(`${API_URL}${path}`, () => HttpResponse.json(listed)),
    http.delete(`${API_URL}${path}/:connectionId`, ({ params, request }) => {
      const connectionId = String(params.connectionId);
      sent.push({ connectionId, idempotencyKey: request.headers.get("Idempotency-Key") });
      listed.splice(
        listed.findIndex(({ id }) => id === connectionId),
        1,
      );
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return sent;
}

async function askToDisconnect(user: ReturnType<typeof userEvent.setup>, name: string) {
  const row = (await screen.findByRole("cell", { name })).closest("tr");
  await user.click(within(row as HTMLElement).getByRole("button", { name: "Disconnect" }));
  return screen.findByRole("alertdialog", { name: `Disconnect ${name}?` });
}

function disconnectButtonOf(name: string) {
  const row = screen.getByRole("cell", { name }).closest("tr") as HTMLElement;
  return within(row).getByRole("button", { name: "Disconnect" });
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

  it("says No access without identity:agents:list, calling nothing", async () => {
    // given
    const person = anOwnerWithout(["identity:agents:list"]);
    const [account] = person.accounts;

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: person });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
  });

  it("asks before disconnecting, naming the agent and the account, with no axe violations", async () => {
    // given
    const { user, path } = openAgents([claude]);
    const sent = connected(path, [claude]);

    // when
    const dialog = await askToDisconnect(user, "Claude");

    // then
    expect(
      within(dialog).getByText(
        "It can no longer work in Casa Ferreira. To use it again, connect it again from the agent.",
      ),
    ).toBeDefined();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDefined();
    expect(sent).toEqual([]);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("disconnects the agent once confirmed: it leaves the list, a toast says so, and focus moves to the next row's Disconnect", async () => {
    // given
    const { user, path } = openAgents([claude, claudeCode, chatgpt]);
    const sent = connected(path, [claude, claudeCode, chatgpt]);
    const dialog = await askToDisconnect(user, "Claude Code");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    expect(await screen.findByText("Agent disconnected.")).toBeDefined();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.queryByRole("cell", { name: "Claude Code" })).toBeNull();
    expect(sent).toEqual([{ connectionId: claudeCode.id, idempotencyKey: expect.any(String) }]);
    await waitFor(() => expect(document.activeElement).toBe(disconnectButtonOf("ChatGPT")));
  });

  it("moves focus to the previous row's Disconnect after disconnecting the last row", async () => {
    // given
    const { user, path } = openAgents([claude, chatgpt]);
    connected(path, [claude, chatgpt]);
    const dialog = await askToDisconnect(user, "ChatGPT");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    await waitFor(() => expect(document.activeElement).toBe(disconnectButtonOf("Claude")));
    expect(screen.queryByRole("cell", { name: "ChatGPT" })).toBeNull();
  });

  it("moves focus to the page's title, and says how to connect one, after disconnecting the only agent", async () => {
    // given
    const { user, path } = openAgents([claude]);
    connected(path, [claude]);
    const dialog = await askToDisconnect(user, "Claude");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    expect(await screen.findByRole("heading", { name: "No agents connected" })).toBeDefined();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { level: 1, name: "Agents" }),
      ),
    );
  });

  it("keeps the agent, sending nothing, when you cancel, giving focus back to its Disconnect", async () => {
    // given
    const { user, path } = openAgents([claude]);
    const sent = connected(path, [claude]);
    const dialog = await askToDisconnect(user, "Claude");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);
    await waitFor(() => expect(document.activeElement).toBe(disconnectButtonOf("Claude")));
  });

  it("holds the dialog open, Cancel and Escape waiting, with a spinner, until the API answers", async () => {
    // given
    const { user, path } = openAgents([claude]);
    const disconnection = answerOnRelease("delete", `${path}/${claude.id}`);
    api.use(disconnection.handler);
    await user.click(
      within(await askToDisconnect(user, "Claude")).getByRole("button", { name: "Disconnect" }),
    );

    // when
    await user.keyboard("{Escape}");

    // then
    const dialog = screen.getByRole("alertdialog", { name: "Disconnect Claude?" });
    expect(within(dialog).getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(
      true,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, PENDING_MS)));
    expect(
      within(dialog)
        .getByRole("button", { name: "Disconnect" })
        .querySelector("[data-slot=spinner]"),
    ).not.toBeNull();
    api.use(answer("get", path, []));
    disconnection.release();
    expect(await screen.findByText("Agent disconnected.")).toBeDefined();
  });

  it("says it couldn't disconnect the agent, with the reference, keeping it listed, when the API fails", async () => {
    // given
    const { user, path } = openAgents([claude]);
    api.use(
      refuse("delete", `${path}/${claude.id}`, 500, "server.error", {
        traceId: "9a01bc33c5e74a8b9d0f1e2a3b4c5d6f",
      }),
    );
    const dialog = await askToDisconnect(user, "Claude");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    expect(await screen.findByText("Couldn't disconnect the agent. Try again.")).toBeDefined();
    expect(screen.getByText("9a01bc33")).toBeDefined();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("cell", { name: "Claude" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(disconnectButtonOf("Claude")));
  });

  it("says it couldn't disconnect the agent, with no reference, keeping it listed, when the API refuses it as not found", async () => {
    // given
    const { user, path } = openAgents([claude]);
    api.use(
      refuse("delete", `${path}/${claude.id}`, 404, "identity.agent.not_found", {
        traceId: "9a01bc33c5e74a8b9d0f1e2a3b4c5d6f",
      }),
    );
    const dialog = await askToDisconnect(user, "Claude");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    expect(await screen.findByText("Couldn't disconnect the agent. Try again.")).toBeDefined();
    expect(screen.queryByText("9a01bc33")).toBeNull();
    expect(screen.queryByText(/Reference/)).toBeNull();
    expect(screen.getByRole("cell", { name: "Claude" })).toBeDefined();
  });

  it("says it couldn't disconnect the agent, with no reference, when the API doesn't answer", async () => {
    // given
    const { user, path } = openAgents([claude]);
    api.use(noAnswer("delete", `${path}/${claude.id}`));
    const dialog = await askToDisconnect(user, "Claude");

    // when
    await user.click(within(dialog).getByRole("button", { name: "Disconnect" }));

    // then
    expect(await screen.findByText("Couldn't disconnect the agent. Try again.")).toBeDefined();
    expect(screen.queryByText(/Reference/)).toBeNull();
    expect(screen.getByRole("cell", { name: "Claude" })).toBeDefined();
  });

  it("lists the agents read-only, with no Disconnect, without identity:agents:disconnect", async () => {
    // given
    const person = anOwnerWithout(["identity:agents:disconnect"]);
    const [account] = person.accounts;
    api.use(answer("get", `/accounts/${account.id}/identity/agents`, [claude]));

    // when
    renderRoute(`/accounts/${account.id}/settings/agents`, { as: person });

    // then
    expect(await screen.findByRole("cell", { name: "Claude" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Disconnect" })).toBeNull();
  });
});
