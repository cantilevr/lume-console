# Agents

`/accounts/{accountId}/settings/agents`, in `features/identity`: the AI agents connected to the
account, who connected each and when, and Disconnect (`lume-backlog` doc-46, Agents 2). It needs
`identity:agents:list`; Disconnect needs `identity:agents:disconnect`. Both are `OWNER`'s.

Made of `Page`, `PageHeader` ("Agents", and its hint), and `AgentTable`, a `DataTable` of the
agents, or `NoAgents`, a `PageMessage` with how to connect one and lume's MCP address in a
`CopyableField`; a `ConfirmDialog` for Disconnect.

## Calls

| Call | When |
|---|---|
| `GET /accounts/{accountId}/identity/agents`, `useAgents` | The route's loader; coming back to the tab, past `staleTime` |
| `DELETE /accounts/{accountId}/identity/agents/{connectionId}`, `useDisconnectAgent`, with an `Idempotency-Key` | Disconnect, once confirmed |

- **The list** is every agent connected now, newest first, as the API gives it, all at once: an
  account has few, so there's no "Load more". Each row: the agent's name, `clientName`; where it
  returns to, `redirectHost`; who connected it, `personName`; when, `connectedAt`, as a date; when it
  was last used, `lastUsedAt`, as a date and time; and Disconnect, with `identity:agents:disconnect`.
- **It isn't live:** the account's stream carries no messages about agents, so the list loads when
  the page opens and when you come back to the tab (see `data.md`). An agent connected meanwhile
  shows then.
- **Disconnect**, an outline button at the end of each row, under a header only screen readers read,
  asks first, naming the agent: "Disconnect Claude?", "It can no longer work in
  {{account}}. To use it again, connect it again from the agent.", with Disconnect, destructive, and
  Cancel. The dialog waits for the answer, its Cancel disabled and Escape doing nothing, as Remove
  does on a wine. Once it answers, `useDisconnectAgent` drops the row from the cache and loads the
  list again, and a toast says "Agent disconnected.". Focus moves to the next row's Disconnect, else
  the previous one's, else the page's title.
- A disconnect that fails, no answer, a 5xx or any refusal, closes the dialog with a toast,
  "Couldn't disconnect the agent. Try again.", the reference when there's one, and the row stays.
  Disconnecting an agent already gone answers 204 too, so it reads as done. A 403 `access.denied` shows
  only the access toast (`access.md`).
- **With none,** `Empty`: "No agents connected", "Add lume to your agent, then allow it here when it
  asks.", and lume's MCP address in a read-only field with Copy, which says "Copied" for 2 seconds,
  as the shared link's does. The address is the API's, `VITE_API_URL` resolved against Console's own
  origin, with `/mcp` after it: `https://api.lumeserve.com/mcp` in production.
- Settings shows it as "Agents", after Languages, only with `identity:agents:list` (see `shell.md`).
- The tab's title is "Agents · Casa Ferreira · lume". While it loads it shows `AgentsSkeleton`: the
  header and three rows.

## States

| State | Shows | Owner |
|---|---|---|
| [Agents](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#agents) | The table, newest first | The page |
| [None](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#agents-none) | `NoAgents`, with the MCP address and Copy | The page, which shows it; `NoAgents`, what it says |
| Copied | "Copied" in Copy for 2 seconds | `CopyableField` |
| [Disconnecting](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#agents-disconnecting) | The dialog, naming the agent | The page |
| Disconnecting, waiting | The dialog's Disconnect shows a spinner, after `data.md`'s delay; Cancel and Escape wait | The page |
| Couldn't disconnect | A toast, the row stays | The page |
| [Without `identity:agents:disconnect`](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#agents-read-only) | The table, without Disconnect | The page |
| [Loading](https://claude.ai/artifact/ACp8zsHfLyQ9AFe7f12HUs#agents-loading) | `AgentsSkeleton` | The page |
| Couldn't load | "This page couldn't load.", in the shell (see `errors.md`) | `PageError` |

## Text

| Key | English | Portuguese |
|---|---|---|
| `agents` | Agents | Agentes |
| `agentsHint` | AI agents that work in this account as whoever connected them. | Agentes de IA que trabalham nesta conta em nome de quem os ligou. |
| `agentName` | Agent | Agente |
| `agentReturnsTo` | Returns to | Volta para |
| `agentConnectedBy` | Connected by | Ligado por |
| `agentConnectedAt` | Connected | Ligado em |
| `agentLastUsed` | Last used | Último uso |
| `disconnect` | Disconnect | Desligar |
| `cancel` | Cancel | Cancelar |
| `disconnectTitle` | Disconnect {{agent}}? | Desligar {{agent}}? |
| `disconnectBody` | It can no longer work in {{account}}. To use it again, connect it again from the agent. | Deixa de poder trabalhar em {{account}}. Para o usar de novo, volte a ligá-lo a partir do agente. |
| `agentDisconnected` | Agent disconnected. | Agente desligado. |
| `disconnectFailed` | Couldn't disconnect the agent. Try again. | Não foi possível desligar o agente. Tente de novo. |
| `identity.agent.not_found` | This agent is no longer connected. | Este agente já não está ligado. |
| `noAgentsTitle` | No agents connected | Nenhum agente ligado |
| `noAgentsBody` | Add lume to your agent, then allow it here when it asks. | Adicione o lume ao seu agente e, quando ele pedir, permita-o aqui. |
| `mcpAddress` | lume's address for agents | Endereço do lume para agentes |
| `copy` | Copy | Copiar |
| `copied` | Copied | Copiado |
