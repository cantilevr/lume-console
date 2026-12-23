import type { AgentResponse } from "@cantilevr/lume-api-client";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAgent } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function rowsOf(agents: AgentResponse[]) {
  const owner = anOwner();
  const [account] = owner.accounts;
  api.use(answer("get", `/accounts/${account.id}/identity/agents`, agents));
  renderRoute(`/accounts/${account.id}/settings/agents`, { as: owner });

  const table = await screen.findByRole("table");
  const [header, ...rows] = within(table).getAllByRole("row");
  return { header, rows };
}

function cellsOf(row: HTMLElement) {
  return Array.from(row.children, (cell) => cell.textContent);
}

describe("AgentTable", () => {
  it("names its columns", async () => {
    // when
    const { header } = await rowsOf([anAgent()]);

    // then
    expect(cellsOf(header)).toEqual([
      "Agent",
      "Returns to",
      "Connected by",
      "Connected",
      "Last used",
      "Disconnect",
    ]);
  });

  it("shows each agent's name, where it returns to, who connected it, the day, and when it was last used", async () => {
    // given
    const agent = anAgent({
      clientName: "Claude Code",
      redirectHost: "127.0.0.1",
      personName: "Rui Ferreira",
      connectedAt: new Date(2026, 11, 10, 18, 0).toISOString(),
      lastUsedAt: new Date(2026, 11, 17, 18, 5).toISOString(),
    });

    // when
    const { rows } = await rowsOf([agent]);

    // then
    expect(cellsOf(rows[0])).toEqual([
      "Claude Code",
      "127.0.0.1",
      "Rui Ferreira",
      "10/12/2026",
      "17/12/2026, 18:05",
      "Disconnect",
    ]);
  });

  it("keeps the API's order, newest first", async () => {
    // given
    const agents = [anAgent({ clientName: "Claude" }), anAgent({ clientName: "ChatGPT" })];

    // when
    const { rows } = await rowsOf(agents);

    // then
    expect(rows.map((row) => cellsOf(row)[0])).toEqual(["Claude", "ChatGPT"]);
  });
});
