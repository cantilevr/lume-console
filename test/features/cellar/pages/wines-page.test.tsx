import type { WineResponse, WineResponsePage } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { winesQuery } from "@/features/cellar/api/use-wines";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, apiUrl } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function anOwnerWithCellar() {
  const owner = anOwner({ address: "quinta-x", products: ["cellar"] });
  const [account] = owner.accounts;
  return { owner, account };
}

type Answer = WineResponsePage | "held" | "failed";

const traceId = "7c1e2a90b3d54f6a8c9e0b1d2f3a4c5e";

function answerWines(accountId: string, answers: Record<string, Answer>) {
  const asked: URLSearchParams[] = [];
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);
  api.use(
    http.get(`${apiUrl}/accounts/${accountId}/cellar/wines`, async ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(query);
      const key = ["after", "status", "producer", "region", "grape"]
        .map((name) => query.get(name))
        .find((value) => value !== null);
      const given = answers[key ?? "first"];
      if (given === "held") await released;
      if (given === "failed" || given === "held") return aServerError();
      return HttpResponse.json(given);
    }),
  );
  return { asked, release };
}

function aServerError() {
  return HttpResponse.json(
    { type: "about:blank", status: 500, code: "server.error", params: {} },
    {
      status: 500,
      headers: { "Content-Type": "application/problem+json", "Lume-Trace-Id": traceId },
    },
  );
}

function aCountedPageOf(wines: WineResponse[], total: number, next: string | null = null) {
  return { ...aPageOf(wines, next), total };
}

async function mainOf() {
  return within(await screen.findByRole("main"));
}

describe("Wines", () => {
  it("lists the wines, with their count", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, {
      first: aCountedPageOf(
        [aWine({ name: { pt: "Reserva" } }), aWine({ name: { pt: "Redoma" } })],
        2,
      ),
    });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = await mainOf();
    expect(await main.findByText("2 wines")).toBeDefined();
    expect(main.getByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(main.getByRole("cell", { name: "Redoma" })).toBeDefined();
    expect(main.getByRole("radio", { name: "All" }).getAttribute("aria-checked")).toBe("true");
    expect(main.queryByRole("button", { name: "Load more" })).toBeNull();
    expect(main.queryByRole("heading", { name: "No wines yet" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("says No wines yet in an account with none, without the filters", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = await mainOf();
    expect(await main.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(main.getByRole("heading", { level: 2, name: "No wines yet" })).toBeDefined();
    expect(main.getByText("Add your first wine.")).toBeDefined();
    expect(main.queryByRole("radiogroup", { name: "Status" })).toBeNull();
    await waitFor(() => expect(document.title).toBe("Wines · Casa Ferreira · lume"));
  });

  it("offers Add a wine in its header and in No wines yet, which opens Add a wine", async () => {
    // given
    const user = userEvent.setup();
    const { owner, account } = anOwnerWithCellar();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("heading", { level: 2, name: "No wines yet" });
    const [inHeader, inMessage] = main.getAllByRole("link", { name: "Add a wine" });

    // when
    await user.click(inMessage);

    // then
    expect(inHeader.getAttribute("href")).toBe(`/accounts/${account.id}/cellar/wines/new`);
    expect(await screen.findByRole("heading", { level: 1, name: "Add a wine" })).toBeDefined();
  });

  it("offers no Add a wine without cellar:wines:add", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: aPerson({ accounts: [account] }) });

    // then
    const main = await mainOf();
    expect(await main.findByRole("heading", { level: 2, name: "No wines yet" })).toBeDefined();
    expect(main.queryByRole("link", { name: "Add a wine" })).toBeNull();
  });

  it("says buyers can't contact the seller or send a cart without WhatsApp, with Add WhatsApp, which opens Details", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner({ address: "quinta-x", whatsapp: null, products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const notice = within(await screen.findByRole("alert"));
    expect(
      notice.getByText("Buyers can't contact you or send you a cart until you add your WhatsApp."),
    ).toBeDefined();

    // when
    await user.click(notice.getByRole("link", { name: "Add WhatsApp" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Details" })).toBeDefined();
  });

  it("says buyers can't contact the seller or send a cart without WhatsApp, with no Add WhatsApp, without account:details:change", async () => {
    // given
    const account = anAccount({
      whatsapp: null,
      products: ["cellar"],
      permissions: ["cellar:wines:list"],
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: aPerson({ accounts: [account] }) });

    // then
    const notice = within(await screen.findByRole("alert"));
    expect(
      notice.getByText("Buyers can't contact you or send you a cart until you add your WhatsApp."),
    ).toBeDefined();
    expect(notice.queryByRole("link")).toBeNull();
  });

  it("says buyers can't contact the seller or send a cart without WhatsApp, in Portuguese", async () => {
    // given
    const account = anAccount({
      whatsapp: null,
      products: ["cellar"],
      permissions: ["cellar:wines:list"],
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    const notice = within(await screen.findByRole("alert"));
    expect(
      notice.getByText(
        "Os compradores não o podem contactar nem enviar um carrinho até adicionar o seu WhatsApp.",
      ),
    ).toBeDefined();
  });

  it("says nothing about WhatsApp once the account has one", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = await mainOf();
    expect(await main.findByRole("heading", { level: 2, name: "No wines yet" })).toBeDefined();
    expect(main.queryByRole("alert")).toBeNull();
  });

  it("narrows the wines to a status, kept in the address", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      DRAFT: aCountedPageOf([aWine({ name: { pt: "Rascunho" } })], 1),
    });
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.click(main.getByRole("radio", { name: "Drafts" }));

    // then
    expect(await main.findByRole("cell", { name: "Rascunho" })).toBeDefined();
    expect(main.queryByRole("cell", { name: "Reserva" })).toBeNull();
    expect(router.state.location.search).toEqual({ status: "DRAFT" });
    expect(main.getByRole("radio", { name: "Drafts" }).getAttribute("aria-checked")).toBe("true");
    expect(asked.at(-1)?.get("status")).toBe("DRAFT");
  });

  it("opens on the status its address holds", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      PUBLISHED: aCountedPageOf([aWine({ status: "PUBLISHED", name: { pt: "Reserva" } })], 1),
    });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines?status=PUBLISHED`, { as: owner });

    // then
    const main = await mainOf();
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(main.getByRole("radio", { name: "Published" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(asked.map((query) => query.get("status"))).toEqual(["PUBLISHED"]);
  });

  it("ignores a status in the address that isn't one", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
    });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines?status=SOLD`, { as: owner });

    // then
    const main = await mainOf();
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(main.getByRole("radio", { name: "All" }).getAttribute("aria-checked")).toBe("true");
    expect(asked.map((query) => query.has("status"))).toEqual([false]);
  });

  it("says No wines match when a status matches none, and clearing it lists them all", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      PUBLISHED: aCountedPageOf([], 0),
    });
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines?status=PUBLISHED`, {
      as: owner,
    });
    const main = await mainOf();
    expect(
      await main.findByRole("heading", { level: 2, name: "No wines match these filters." }),
    ).toBeDefined();
    expect(main.queryByRole("heading", { name: "No wines yet" })).toBeNull();
    expect(main.getByRole("radiogroup", { name: "Status" })).toBeDefined();

    // when
    await userEvent.click(main.getByRole("link", { name: "Clear filters" }));

    // then
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(router.state.location.search).toEqual({});
  });

  it("loads the next page under the first with Load more, until there's none", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 128, "page-2"),
      "page-2": aPageOf([aWine({ name: { pt: "Redoma" } })]),
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    expect(await main.findByText("128 wines")).toBeDefined();

    // when
    await userEvent.click(main.getByRole("button", { name: "Load more" }));

    // then
    expect(await main.findByRole("cell", { name: "Redoma" })).toBeDefined();
    expect(main.getByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(main.getByText("128 wines")).toBeDefined();
    expect(main.queryByRole("button", { name: "Load more" })).toBeNull();
    expect(asked.at(-1)?.get("after")).toBe("page-2");
  });

  it("disables Load more at once while the next page loads, and shows its spinner", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { release } = answerWines(account.id, {
      first: aCountedPageOf([aWine()], 128, "page-2"),
      "page-2": "held",
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    const loadMore = await main.findByRole("button", { name: "Load more" });

    // when
    await userEvent.click(loadMore);

    // then
    expect(loadMore.hasAttribute("disabled")).toBe(true);
    await waitFor(() => expect(loadMore.querySelector("[data-slot=spinner]")).not.toBeNull());
    release();
  });

  it("says it couldn't load more, with the reference, and Load more stays", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 128, "page-2"),
      "page-2": "failed",
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();

    // when
    await userEvent.click(await main.findByRole("button", { name: "Load more" }));

    // then
    expect(await main.findByText("Couldn't load more wines. Try again.")).toBeDefined();
    expect(main.getByText(traceId.slice(0, 8))).toBeDefined();
    expect(main.getByRole("cell", { name: "Reserva" })).toBeDefined();
    await waitFor(() =>
      expect(main.getByRole("button", { name: "Load more" }).hasAttribute("disabled")).toBe(false),
    );
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 128, "page-2"),
    });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    const main = await mainOf();
    expect(await main.findByRole("heading", { level: 1, name: "Vinhos" })).toBeDefined();
    expect(main.getByText("128 vinhos")).toBeDefined();
    expect(main.getByRole("button", { name: "Carregar mais" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Vinhos · Casa Ferreira · lume"));
  });

  it("says No wines yet in Portuguese", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    const main = await mainOf();
    expect(await main.findByRole("heading", { level: 2, name: "Ainda sem vinhos" })).toBeDefined();
    expect(main.getByText("Adicione o primeiro vinho.")).toBeDefined();
  });

  it("says Couldn't load more in Portuguese", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    answerWines(account.id, {
      first: aCountedPageOf([aWine()], 128, "page-2"),
      "page-2": "failed",
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });
    const main = await mainOf();

    // when
    await userEvent.click(await main.findByRole("button", { name: "Carregar mais" }));

    // then
    expect(
      await main.findByText("Não foi possível carregar mais vinhos. Tente de novo."),
    ).toBeDefined();
  });

  it("narrows the wines to a producer picked from the suggestions, sent as spelt", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      "Quinta do Crasto": aCountedPageOf([aWine({ name: { pt: "Crasto" } })], 1),
    });
    api.use(
      answer("get", `/accounts/${account.id}/cellar/suggestions`, {
        values: ["Quinta do Crasto"],
      }),
    );
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.type(main.getByRole("combobox", { name: "Producer" }), "quin");
    await userEvent.click(await screen.findByRole("option", { name: "Quinta do Crasto" }));

    // then
    expect(await main.findByRole("cell", { name: "Crasto" })).toBeDefined();
    expect(router.state.location.search).toEqual({ producer: "Quinta do Crasto" });
    expect(asked.at(-1)?.get("producer")).toBe("Quinta do Crasto");
  });

  it("narrows the wines to a region typed and not picked, sent as typed on Enter", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Dão: aCountedPageOf([aWine({ name: { pt: "Encruzado" } })], 1),
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/suggestions`, { values: [] }));
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.type(main.getByRole("combobox", { name: "Region" }), " Dão {Enter}");

    // then
    expect(await main.findByRole("cell", { name: "Encruzado" })).toBeDefined();
    expect(router.state.location.search).toEqual({ region: "Dão" });
    expect(asked.at(-1)?.get("region")).toBe("Dão");
  });

  it("narrows the wines to a grape typed, on leaving it", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Baga: aCountedPageOf([aWine({ name: { pt: "Bairrada" } })], 1),
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/suggestions`, { values: [] }));
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.type(main.getByRole("combobox", { name: "Grape" }), "Baga");
    await userEvent.tab();

    // then
    expect(await main.findByRole("cell", { name: "Bairrada" })).toBeDefined();
    expect(router.state.location.search).toEqual({ grape: "Baga" });
    expect(asked.at(-1)?.get("grape")).toBe("Baga");
  });

  it("opens on the filters its address holds", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      PUBLISHED: aCountedPageOf([aWine({ status: "PUBLISHED", name: { pt: "Reserva" } })], 1),
    });

    // when
    renderRoute(
      `/accounts/${account.id}/cellar/wines?status=PUBLISHED&producer=Niepoort&region=Douro&grape=Baga`,
      { as: owner },
    );

    // then
    const main = await mainOf();
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(main.getByRole<HTMLInputElement>("combobox", { name: "Producer" }).value).toBe(
      "Niepoort",
    );
    expect(main.getByRole<HTMLInputElement>("combobox", { name: "Region" }).value).toBe("Douro");
    expect(main.getByRole<HTMLInputElement>("combobox", { name: "Grape" }).value).toBe("Baga");
    expect(asked.map((query) => query.toString())).toEqual([
      "limit=50&count=true&status=PUBLISHED&producer=Niepoort&region=Douro&grape=Baga",
    ]);
  });

  it("widens the wines again once a filter is emptied", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Niepoort: aCountedPageOf([aWine({ name: { pt: "Redoma" } })], 1),
    });
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines?producer=Niepoort`, {
      as: owner,
    });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Redoma" });

    // when
    await userEvent.clear(main.getByRole("combobox", { name: "Producer" }));
    await userEvent.keyboard("{Enter}");

    // then
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(router.state.location.search).toEqual({});
    expect(asked.at(-1)?.has("producer")).toBe(false);
  });

  it("says No wines match when a producer matches none, and its Clear filters lists them all", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Adega: aCountedPageOf([], 0),
    });
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines?producer=Adega`, {
      as: owner,
    });
    const main = await mainOf();
    expect(
      await main.findByRole("heading", { level: 2, name: "No wines match these filters." }),
    ).toBeDefined();
    expect(main.queryByRole("heading", { name: "No wines yet" })).toBeNull();

    // when
    await userEvent.click(main.getByRole("link", { name: "Clear filters" }));

    // then
    expect(await main.findByRole("cell", { name: "Reserva" })).toBeDefined();
    expect(router.state.location.search).toEqual({});
    expect(main.getByRole<HTMLInputElement>("combobox", { name: "Producer" }).value).toBe("");
  });

  it("says No wines match in Portuguese", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    answerWines(account.id, { PUBLISHED: aCountedPageOf([], 0) });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines?status=PUBLISHED`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    const main = await mainOf();
    expect(
      await main.findByRole("heading", { name: "Nenhum vinho corresponde a estes filtros." }),
    ).toBeDefined();
    expect(main.getByRole("link", { name: "Limpar filtros" })).toBeDefined();
  });

  it("shows its skeleton while a changed filter's wines load", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { release } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      DRAFT: "held",
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await screen.findByRole("main");
    await within(main).findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.click(within(main).getByRole("radio", { name: "Drafts" }));

    // then
    await waitFor(() =>
      expect(main.querySelector("[data-slot=data-table] [data-slot=skeleton]")).not.toBeNull(),
    );
    expect(within(main).queryByRole("cell", { name: "Reserva" })).toBeNull();
    expect(within(main).getByRole("radio", { name: "Drafts" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(within(main).getByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    release();
  });

  it("keeps the focus in a filter while the wines it changed load", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { release } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Douro: "held",
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/suggestions`, { values: [] }));
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await screen.findByRole("main");
    await within(main).findByRole("cell", { name: "Reserva" });
    const region = within(main).getByRole("combobox", { name: "Region" });

    // when
    await userEvent.type(region, "Douro{Enter}");

    // then
    await waitFor(() =>
      expect(main.querySelector("[data-slot=data-table] [data-slot=skeleton]")).not.toBeNull(),
    );
    expect(document.activeElement).toBe(region);
    release();
  });

  it("keeps a filter applied while its wines load when another one changes", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const { asked, release } = answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      Douro: "held",
      DRAFT: aCountedPageOf([aWine({ name: { pt: "Rascunho do Douro" } })], 1),
    });
    api.use(answer("get", `/accounts/${account.id}/cellar/suggestions`, { values: [] }));
    const { router } = renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });

    // when
    await userEvent.type(main.getByRole("combobox", { name: "Region" }), "Douro{Enter}");
    await userEvent.click(main.getByRole("radio", { name: "Drafts" }));

    // then
    expect(await main.findByRole("cell", { name: "Rascunho do Douro" })).toBeDefined();
    expect(router.state.location.search).toEqual({ region: "Douro", status: "DRAFT" });
    expect(asked.at(-1)?.get("region")).toBe("Douro");
    expect(main.getByRole<HTMLInputElement>("combobox", { name: "Region" }).value).toBe("Douro");
    release();
  });

  it("says the page couldn't load when a changed filter's wines fail, and loads them on Try again", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, {
      first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1),
      DRAFT: "failed",
    });
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });
    await userEvent.click(main.getByRole("radio", { name: "Drafts" }));
    expect(await screen.findByRole("heading", { name: "This page couldn't load." })).toBeDefined();
    answerWines(account.id, { DRAFT: aCountedPageOf([aWine({ name: { pt: "Rascunho" } })], 1) });

    // when
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    // then
    expect(await screen.findByRole("cell", { name: "Rascunho" })).toBeDefined();
  });

  it("loads its list again on coming back once it was marked stale, never showing the one cached", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    answerWines(account.id, { first: aCountedPageOf([aWine({ name: { pt: "Reserva" } })], 1) });
    const { router, queryClient } = renderRoute(`/accounts/${account.id}/cellar/wines`, {
      as: owner,
    });
    const main = await mainOf();
    await main.findByRole("cell", { name: "Reserva" });
    await router.navigate({ to: "/accounts/$accountId", params: { accountId: account.id } });
    await waitFor(() => expect(main.queryByRole("cell", { name: "Reserva" })).toBeNull());
    await queryClient.invalidateQueries({ queryKey: winesQuery(account.id).queryKey });
    const held = answerOnRelease(
      "get",
      `/accounts/${account.id}/cellar/wines`,
      aCountedPageOf([aWine({ name: { pt: "Encruzado" } })], 1),
    );
    api.use(held.handler);

    // when
    void router.navigate({
      to: "/accounts/$accountId/cellar/wines",
      params: { accountId: account.id },
    });

    // then
    await waitFor(() => expect(router.state.status).toBe("pending"));
    expect(screen.queryByRole("cell", { name: "Reserva" })).toBeNull();
    held.release();
    expect(await screen.findByRole("cell", { name: "Encruzado" })).toBeDefined();
    expect(screen.queryByRole("cell", { name: "Reserva" })).toBeNull();
  });

  it("shows its skeleton while the wines load", async () => {
    // given
    const { owner, account } = anOwnerWithCellar();
    const wines = answerOnRelease("get", `/accounts/${account.id}/cellar/wines`, aPageOf([]));
    api.use(wines.handler);

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const main = await screen.findByRole("main");
    await waitFor(() => expect(main.querySelector("[data-slot=data-table]")).not.toBeNull());
    expect(within(main).queryByRole("heading", { name: "Wines" })).toBeNull();
    wines.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
  });
});
