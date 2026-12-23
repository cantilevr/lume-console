import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { answerWineCounts, type Counts } from "../../../builders/wine";
import { wineCountsQuery } from "@/features/cellar/api/use-wine-counts";
import { STALE_TIME } from "@/platform/api/query-client";
import { api, API_URL, refuse } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

function anOwnerWithCellar(): Person {
  return anOwner({ products: ["cellar"] });
}

async function cardOf(person: Person) {
  const { queryClient } = renderRoute(`/accounts/${person.accounts[0]?.id}`, { as: person });
  const heading = await screen.findByRole("heading", { level: 2, name: "Cellar" });
  return { card: within(heading.closest("[data-slot=card]") as HTMLElement), queryClient };
}

function holdWineCounts(accountId: string, counts: Counts) {
  let isAsked = false;
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);

  api.use(
    http.get(`${API_URL}/accounts/${accountId}/cellar/wines`, async ({ request }) => {
      isAsked = true;
      await released;
      const status = new URL(request.url).searchParams.get("status");
      const total = status === "PUBLISHED" ? counts.published : counts.drafts;
      return HttpResponse.json({ items: [], next: null, total });
    }),
  );

  return { wasAsked: () => isAsked, release };
}

function comeBackToTheTabLater() {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
  vi.setSystemTime(Date.now() + STALE_TIME + 1);
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

describe("CellarCard", () => {
  it("shows how many wines are published and how many are drafts", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 12, drafts: 3 }));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("12 published, 3 drafts")).toBeDefined();
    expect(card.getByRole("link", { name: "Open Cellar" }).getAttribute("href")).toBe(
      `/accounts/${owner.accounts[0]?.id}/cellar/wines`,
    );
  });

  it("shows the shared link", async () => {
    // given
    const owner = anOwner({ address: "quinta-x", products: ["cellar"] });
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 12, drafts: 3 }));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
  });

  it("counts one wine in the singular", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 1, drafts: 1 }));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("1 published, 1 draft")).toBeDefined();
  });

  it("says No wines yet. when there are none", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? ""));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("No wines yet.")).toBeDefined();
    expect(card.getByRole("link", { name: "Open Cellar" })).toBeDefined();
    expect(card.getByRole("link", { name: "Add a wine" }).getAttribute("href")).toBe(
      `/accounts/${owner.accounts[0]?.id}/cellar/wines/new`,
    );
  });

  it("offers no Add a wine without cellar:wines:add", async () => {
    // given
    const person = aPerson({
      accounts: [anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] })],
    });
    api.use(answerWineCounts(person.accounts[0]?.id ?? ""));

    // when
    const { card } = await cardOf(person);

    // then
    expect(card.getByText("No wines yet.")).toBeDefined();
    expect(card.queryByRole("link", { name: "Add a wine" })).toBeNull();
  });

  it("offers no Add a wine once there are wines", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 0, drafts: 1 }));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("0 published, 1 draft")).toBeDefined();
    expect(card.queryByRole("link", { name: "Add a wine" })).toBeNull();
  });

  it("says the wines couldn't load in place of the counts", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("Couldn't load the wines.")).toBeDefined();
    expect(card.getByRole("link", { name: "Open Cellar" })).toBeDefined();
  });

  it("refreshes the counts when you come back to the tab", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    const counts: Counts = { published: 12, drafts: 3 };
    api.use(answerWineCounts(accountId, counts));
    const { card } = await cardOf(owner);
    expect(card.getByText("12 published, 3 drafts")).toBeDefined();
    counts.published = 13;

    // when
    comeBackToTheTabLater();

    // then
    expect(await card.findByText("13 published, 3 drafts")).toBeDefined();
  });

  it("loads the counts again when you come back to the tab after they failed", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));
    const { card } = await cardOf(owner);
    expect(card.getByText("Couldn't load the wines.")).toBeDefined();
    api.use(answerWineCounts(accountId, { published: 12, drafts: 3 }));

    // when
    comeBackToTheTabLater();

    // then
    expect(await card.findByText("12 published, 3 drafts")).toBeDefined();
  });

  it("keeps saying the wines couldn't load while it loads them again", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));
    const { card } = await cardOf(owner);
    const held = holdWineCounts(accountId, { published: 4, drafts: 2 });

    // when
    comeBackToTheTabLater();

    // then
    await waitFor(() => expect(held.wasAsked()).toBe(true));
    expect(card.getByText("Couldn't load the wines.")).toBeDefined();
    expect(card.queryByText("4 published, 2 drafts")).toBeNull();
    held.release();
    expect(await card.findByText("4 published, 2 drafts")).toBeDefined();
  });

  it("keeps the counts it shows when loading them again fails", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(answerWineCounts(accountId, { published: 12, drafts: 3 }));
    const { card, queryClient } = await cardOf(owner);
    expect(card.getByText("12 published, 3 drafts")).toBeDefined();
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));

    // when
    comeBackToTheTabLater();

    // then
    await waitFor(() =>
      expect(queryClient.getQueryState(wineCountsQuery(accountId).queryKey)?.status).toBe("error"),
    );
    expect(card.getByText("12 published, 3 drafts")).toBeDefined();
    expect(card.queryByText("Couldn't load the wines.")).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 0, drafts: 1 }));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("0 publicados, 1 rascunho")).toBeDefined();
    expect(card.getByRole("link", { name: "Abrir Cellar" })).toBeDefined();
  });

  it("says No wines yet. in Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    api.use(answerWineCounts(owner.accounts[0]?.id ?? ""));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("Ainda sem vinhos.")).toBeDefined();
  });

  it("says the wines couldn't load in Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));

    // when
    const { card } = await cardOf(owner);

    // then
    expect(card.getByText("Não foi possível carregar os vinhos.")).toBeDefined();
  });
});
