import { screen, within } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { aMe } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { answerWineCounts, type Counts } from "../../../builders/wine";
import { staleTime } from "@/platform/api/query-client";
import { api, refuse } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

function anOwnerWithCellar(): Person {
  return anOwner({ products: ["cellar"] });
}

async function cardOf(person: Person) {
  renderRoute(`/accounts/${person.accounts[0]?.id}`, { as: person });
  const heading = await screen.findByRole("heading", { level: 2, name: "Cellar" });
  return within(heading.closest("[data-slot=card]") as HTMLElement);
}

function comeBackToTheTabLater() {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
  vi.setSystemTime(Date.now() + staleTime + 1);
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

describe("CellarCard", () => {
  it("shows how many wines are published and how many are drafts", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 12, drafts: 3 }));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("12 published, 3 drafts")).toBeDefined();
    expect(card.getByRole("link", { name: "Open Cellar" })).toBeDefined();
  });

  it("counts one wine in the singular", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 1, drafts: 1 }));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("1 published, 1 draft")).toBeDefined();
  });

  it("says No wines yet. when there are none", async () => {
    // given
    const owner = anOwnerWithCellar();
    api.use(answerWineCounts(owner.accounts[0]?.id ?? ""));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("No wines yet.")).toBeDefined();
    expect(card.getByRole("link", { name: "Open Cellar" })).toBeDefined();
  });

  it("says the wines couldn't load in place of the counts", async () => {
    // given
    const owner = anOwnerWithCellar();
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));

    // when
    const card = await cardOf(owner);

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
    const card = await cardOf(owner);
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
    const card = await cardOf(owner);
    expect(card.getByText("Couldn't load the wines.")).toBeDefined();
    api.use(answerWineCounts(accountId, { published: 12, drafts: 3 }));

    // when
    comeBackToTheTabLater();

    // then
    expect(await card.findByText("12 published, 3 drafts")).toBeDefined();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    api.use(answerWineCounts(owner.accounts[0]?.id ?? "", { published: 12, drafts: 1 }));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("12 publicados, 1 rascunho")).toBeDefined();
    expect(card.getByRole("link", { name: "Abrir Cellar" })).toBeDefined();
  });

  it("says No wines yet. in Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    api.use(answerWineCounts(owner.accounts[0]?.id ?? ""));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("Ainda sem vinhos.")).toBeDefined();
  });

  it("says the wines couldn't load in Portuguese", async () => {
    // given
    const owner = { ...anOwnerWithCellar(), me: aMe({ language: "pt" }) };
    const accountId = owner.accounts[0]?.id ?? "";
    api.use(refuse("get", `/accounts/${accountId}/cellar/wines`, 500, "server.error"));

    // when
    const card = await cardOf(owner);

    // then
    expect(card.getByText("Não foi possível carregar os vinhos.")).toBeDefined();
  });
});
