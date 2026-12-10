import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, onTestFinished } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { answerWineCounts } from "../../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answerOnRelease, api, apiUrl, refuse } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

function askedForWines(accountId: string) {
  const asked: string[] = [];
  const record = ({ request }: { request: Request }) => {
    if (request.url.startsWith(`${apiUrl}/accounts/${accountId}/cellar/wines`)) {
      asked.push(request.url);
    }
  };
  api.events.on("request:start", record);
  onTestFinished(() => api.events.removeListener("request:start", record));
  return asked;
}

describe("Home", () => {
  it("shows an owner the account's name, Edit details and summary", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id));

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    const main = await screen.findByRole("main");
    expect(
      await within(main).findByRole("heading", { level: 1, name: "Casa Ferreira" }),
    ).toBeDefined();
    expect(within(main).getByRole("link", { name: "Edit details" })).toBeDefined();
    expect(within(main).getByText("WhatsApp")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Home · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("hides Edit details from someone who may not change the details", async () => {
    // given
    const account = anAccount({ permissions: ["account:accounts:view"] });

    // when
    renderRoute(`/accounts/${account.id}`, { as: aPerson({ accounts: [account] }) });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: account.name })).toBeDefined();
    expect(screen.queryByRole("link", { name: "Edit details" })).toBeNull();
  });

  it("goes to the details page from Edit details", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id));
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });

    // when
    await user.click(await screen.findByRole("link", { name: "Edit details" }));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/details`),
    );
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const account = anAccount({ permissions: ["account:details:change"] });

    // when
    renderRoute(`/accounts/${account.id}`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("link", { name: "Editar detalhes" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Início · Casa Ferreira · lume"));
  });

  it("shows Cellar's card, with its counts and Open Cellar, with Cellar on and cellar:wines:list", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(answerWineCounts(account.id, { published: 12, drafts: 3 }));

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    const main = within(await screen.findByRole("main"));
    expect(await main.findByRole("heading", { level: 2, name: "Cellar" })).toBeDefined();
    expect(main.getByText("12 published, 3 drafts")).toBeDefined();
    expect(main.getByRole("link", { name: "Open Cellar" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines`,
    );
  });

  it.each([
    ["without cellar:wines:list", aPerson({ accounts: [anAccount({ products: ["cellar"] })] })],
    ["while Cellar is off", anOwner({ products: ["menu"] })],
  ])("shows no card %s, and asks for no wines", async (_, person: Person) => {
    // given
    const [account] = person.accounts;
    const asked = askedForWines(account.id);

    // when
    const { router } = renderRoute(`/accounts/${account.id}`, { as: person });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    const main = within(await screen.findByRole("main"));
    expect(main.getByRole("heading", { level: 1, name: "Casa Ferreira" })).toBeDefined();
    expect(main.queryByRole("heading", { level: 2 })).toBeNull();
    expect(asked).toEqual([]);
  });

  it("shows the rest of the home when the counts can't load", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(refuse("get", `/accounts/${account.id}/cellar/wines`, 500, "server.error"));

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    const main = within(await screen.findByRole("main"));
    expect(await main.findByText("Couldn't load the wines.")).toBeDefined();
    expect(main.getByRole("heading", { level: 1, name: "Casa Ferreira" })).toBeDefined();
    expect(main.getByRole("link", { name: "Edit details" })).toBeDefined();
    expect(main.getByText("+351 912 345 678")).toBeDefined();
  });

  it("shows its skeleton, with a place for Cellar's card, while the counts load", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    const held = answerOnRelease("get", `/accounts/${account.id}/cellar/wines`, {
      items: [],
      next: null,
      total: 0,
    });
    api.use(held.handler);

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    await waitFor(() =>
      expect(document.querySelectorAll("main [data-slot=skeleton]")).toHaveLength(7),
    );
    held.release();
    expect(await screen.findByText("No wines yet.")).toBeDefined();
  });
});
