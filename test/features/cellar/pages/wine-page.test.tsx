import type { ChangeWineRequest, WineResponse } from "@cantilevr/lume-api-client";
import { act, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { STALE_TIME } from "@/platform/api/query-client";
import { PENDING_MS } from "@/platform/loading/use-delayed-pending";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, API_URL, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const crasto = {
  producer: "Quinta do Crasto",
  name: { pt: "Reserva" },
  region: "Douro",
  grapes: ["Touriga Nacional"],
  vintage: 2019,
  alcohol: 145,
  notes: { pt: "Ameixa." },
  offers: [
    {
      volumeMl: 750,
      units: 1,
      price: { cents: 1250, currency: "EUR" as const },
    },
  ],
  version: 4,
};

function anOwnerWithCellar() {
  const owner = anOwner({ products: ["cellar"] });
  const [account] = owner.accounts;
  return { owner, account };
}

function recordChanges(accountId: string, wine: WineResponse) {
  const sent: ChangeWineRequest[] = [];
  api.use(
    http.put(`${API_URL}/accounts/${accountId}/cellar/wines/${wine.id}`, async ({ request }) => {
      const change = (await request.json()) as ChangeWineRequest;
      sent.push(change);
      return HttpResponse.json({ ...wine, ...change, version: change.version + 1 });
    }),
  );

  return sent;
}

async function openWine(wine = aWine(crasto)) {
  const { owner, account } = anOwnerWithCellar();
  const user = userEvent.setup();
  const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;

  api.use(answer("get", path, wine));
  const { router } = renderRoute(path, { as: owner });

  return { user, router, account, wine, path };
}

function removes(path: string) {
  const sent: string[] = [];
  api.use(
    http.delete(`${API_URL}${path}`, ({ request }) => {
      sent.push(new URL(request.url).search);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return sent;
}

async function askToRemove(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "More" }));
  await user.click(await screen.findByRole("menuitem", { name: "Remove" }));
  return screen.findByRole("alertdialog", { name: "Remove this wine?" });
}

const complete = { ...crasto, missing: [] };

function publishes(path: string, wine: WineResponse) {
  const sent: unknown[] = [];
  api.use(
    http.put(`${API_URL}${path}/published`, async ({ request }) => {
      const body = (await request.json()) as { version: number };
      sent.push(body);
      return HttpResponse.json({ ...wine, status: "PUBLISHED", version: body.version + 1 });
    }),
  );

  return sent;
}

function unpublishes(path: string, wine: WineResponse) {
  const sent: string[] = [];
  api.use(
    http.delete(`${API_URL}${path}/published`, ({ request }) => {
      const version = Number(new URL(request.url).searchParams.get("version"));
      sent.push(new URL(request.url).search);
      return HttpResponse.json({ ...wine, status: "DRAFT", version: version + 1 });
    }),
  );

  return sent;
}

function comeBackToTheTabLater() {
  vi.useFakeTimers({ toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
  vi.setSystemTime(Date.now() + STALE_TIME + 1);
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
}

function answerWines(accountId: string) {
  api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])));
}

describe("A wine", () => {
  it("shows its header, its photo and sheet, and its form, filled in", async () => {
    // when
    await openWine();

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeDefined();
    expect(screen.getByText("Draft")).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Producer").value).toBe("Quinta do Crasto");
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Reserva");
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").value).toBe("14.5");
    expect(screen.getByLabelText<HTMLInputElement>("Price").value).toBe("12.50");
    expect(screen.getByRole("group", { name: "Photo" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Technical sheet" })).toBeDefined();
    await waitFor(() =>
      expect(document.title).toBe("Quinta do Crasto Reserva 2019 · Casa Ferreira · lume"),
    );
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("calls a wine with nothing to name it by Wine", async () => {
    // when
    await openWine(aWine({ producer: null, name: null, vintage: null }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wine" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Wine · Casa Ferreira · lume"));
  });

  it("saves the whole wine, each format with its new price, with the version it opened with, and shows the answer", async () => {
    // given
    const { user, account, wine } = await openWine();
    const sent = recordChanges(account.id, wine);
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    const price = await screen.findByLabelText("Price");
    await user.clear(price);
    await user.type(price, "14");
    await user.clear(screen.getByLabelText("Vintage"));
    await user.type(screen.getByLabelText("Vintage"), "2020");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(sent).toEqual([
      {
        producer: "Quinta do Crasto",
        name: { pt: "Reserva" },
        region: "Douro",
        grapes: ["Touriga Nacional"],
        vintage: 2020,
        alcohol: 145,
        notes: { pt: "Ameixa." },
        offers: [
          {
            volumeMl: 750,
            units: 1,
            price: { cents: 1400, currency: "EUR" },
          },
        ],
        version: 4,
      },
    ]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2020" }),
    ).toBeDefined();
    await waitFor(() =>
      expect(document.title).toBe("Quinta do Crasto Reserva 2020 · Casa Ferreira · lume"),
    );
  });

  it("saves a format whose size changed as that size", async () => {
    // given
    const { user, account, wine } = await openWine();
    const sent = recordChanges(account.id, wine);
    await user.click(await screen.findByRole("combobox", { name: "Size" }));
    await user.click(await screen.findByRole("option", { name: "Case of 6 x 750 ml" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(sent.map(({ offers }) => offers)).toEqual([
      [{ volumeMl: 750, units: 6, price: { cents: 1250, currency: "EUR" } }],
    ]);
  });

  it("puts back what's saved on Discard", async () => {
    // given
    const { user } = await openWine();
    await user.type(await screen.findByLabelText("Region"), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Region").value).toBe("Douro");
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
  });

  it("keeps what was typed when the save is stale, and Load the latest puts the latest wine in the form", async () => {
    // given
    const { user, path } = await openWine();
    api.use(refuse("put", path, 409, "conflict.stale"));
    await user.type(await screen.findByLabelText("Region"), " Superior");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("This was changed by someone else since you opened it."),
    ).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Region").value).toBe("Douro Superior");
    api.use(answer("get", path, aWine({ ...crasto, region: "Porto", version: 5 })));

    // when
    await user.click(screen.getByRole("button", { name: "Load the latest" }));

    // then
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLInputElement>("Region").value).toBe("Porto"),
    );
  });

  it("hides the texts in a language the account no longer has, and saves without sending them", async () => {
    // given
    const { user, account, wine } = await openWine(
      aWine({
        ...crasto,
        name: { en: "Reserve" },
        notes: { pt: "Ameixa.", en: "Plum." },
      }),
    );
    const sent = recordChanges(account.id, wine);
    expect((await screen.findByLabelText<HTMLInputElement>("Name")).value).toBe("");
    await user.type(screen.getByLabelText("Region"), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(sent.map(({ name, notes }) => ({ name, notes }))).toEqual([
      { name: null, notes: { pt: "Ameixa." } },
    ]);
  });

  it("names what's missing when a save is refused as incomplete", async () => {
    // given
    const { user, path } = await openWine(aWine({ ...crasto, status: "PUBLISHED", missing: [] }));
    api.use(
      refuse("put", path, 422, "cellar.wine.incomplete", {
        params: { missing: ["producer", "alcohol"] },
      }),
    );
    await user.clear(await screen.findByLabelText("Producer"));
    await user.clear(screen.getByLabelText("Alcohol"));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByText(
        "A published wine needs the producer and the alcohol. Unpublish it first, or fill it in.",
      ),
    ).toBeDefined();
  });

  it("says you already have the wine it would become, links to it, and keeps what was typed", async () => {
    // given
    const { user, account, path } = await openWine();
    const other = aWine();
    api.use(refuse("put", path, 409, "cellar.wine.duplicate", { params: { wine: other.id } }));
    await user.type(await screen.findByLabelText("Name"), " Vinhas Velhas");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("You already have this wine.")).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Reserva Vinhas Velhas");
    expect(screen.getByRole("link", { name: "Open it" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines/${other.id}`,
    );
  });

  it("opens the other wine's own form from the alert", async () => {
    // given
    const { user, account, path } = await openWine();
    const other = aWine({ producer: "Niepoort", name: { pt: "Redoma" }, vintage: 2020 });
    api.use(
      refuse("put", path, 409, "cellar.wine.duplicate", { params: { wine: other.id } }),
      answer("get", `/accounts/${account.id}/cellar/wines/${other.id}`, other),
    );
    await user.type(await screen.findByLabelText("Name"), " Vinhas Velhas");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(await screen.findByRole("link", { name: "Open it" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Discard" }),
    );

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Niepoort Redoma 2020" }),
    ).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Redoma");
    expect(screen.queryByText("You already have this wine.")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty("disabled", true);
  });

  it("says the wine was removed when it's gone on saving", async () => {
    // given
    const { user, account, path } = await openWine();
    await user.type(await screen.findByLabelText("Region"), " Superior");
    api.use(
      refuse("put", path, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByRole("heading", { name: "This wine was removed." })).toBeDefined();
    expect(screen.queryByLabelText("Region")).toBeNull();
  });

  it("says the wine was removed when Load the latest finds it gone", async () => {
    // given
    const { user, account, path } = await openWine();
    api.use(refuse("put", path, 409, "conflict.stale"));
    await user.type(await screen.findByLabelText("Region"), " Superior");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("button", { name: "Load the latest" });
    api.use(
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Load the latest" }));

    // then
    expect(await screen.findByRole("heading", { name: "This wine was removed." })).toBeDefined();
    expect(screen.queryByLabelText("Region")).toBeNull();
  });

  it("shows the wine's values, without its form or photo field, to whoever may not change it", async () => {
    // given
    const reader = anOwnerWithout(["cellar:wines:change"], { products: ["cellar"] });
    const [account] = reader.accounts;
    const wine = aWine(crasto);
    const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
    api.use(answer("get", path, wine));

    // when
    renderRoute(path, { as: reader });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeDefined();
    expect(screen.getByText("Producer").nextElementSibling?.textContent).toBe("Quinta do Crasto");
    expect(screen.getByRole("group", { name: "Technical sheet" }).textContent).toContain("Not set");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /save/i })).toBeNull();
    expect(screen.queryByRole("group", { name: "Photo" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("is read only in Portuguese for a person who reads Portuguese", async () => {
    // given
    const reader = anOwnerWithout(["cellar:wines:change"], { products: ["cellar"] });
    const [account] = reader.accounts;
    const wine = aWine(crasto);
    const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
    api.use(answer("get", path, wine));

    // when
    renderRoute(path, { as: { ...reader, me: aMe({ language: "pt" }) } });

    // then
    expect(await screen.findByText("Produtor")).toBeDefined();
    expect(screen.getByRole("group", { name: "Ficha técnica" }).textContent).toContain(
      "Não definido",
    );
  });

  it("asks before removing the wine, then removes it and goes to Wines, without it", async () => {
    // given
    const { user, account, wine, path } = await openWine();
    const sent = removes(path);
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    const dialog = await askToRemove(user);
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(await screen.findByText("Wine removed.")).toBeDefined();
    expect(sent).toEqual([`?version=${wine.version}`]);
    expect(screen.queryByText("Quinta do Crasto Reserva 2019")).toBeNull();
  });

  it("keeps the wine when you cancel removing it", async () => {
    // given
    const { user, path } = await openWine();
    const sent = removes(path);
    const dialog = await askToRemove(user);

    // when
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeDefined();
  });

  it("holds the dialog open, with a spinner, until the removal answers and Wines has loaded", async () => {
    // given
    const { user, account, path } = await openWine();
    const removal = answerOnRelease("delete", path);
    const lists = answerOnRelease("get", `/accounts/${account.id}/cellar/wines`, aPageOf([]));
    api.use(removal.handler, lists.handler);
    await user.click(within(await askToRemove(user)).getByRole("button", { name: "Remove" }));
    removal.release();

    // when
    await user.keyboard("{Escape}");

    // then
    const dialog = screen.getByRole("alertdialog", { name: "Remove this wine?" });
    expect(
      within(dialog).getByText(
        "It leaves the shared link, with its photo and technical sheet. This can't be undone.",
      ),
    ).toBeDefined();
    expect(within(dialog).getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(
      true,
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Remove" }).querySelector("[data-slot=spinner]"),
      ).not.toBeNull(),
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, PENDING_MS)));
    expect(
      within(screen.getByRole("alertdialog", { name: "Remove this wine?" }))
        .getByRole("button", { name: "Remove" })
        .querySelector("[data-slot=spinner]"),
    ).not.toBeNull();
    lists.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
  });

  it("doesn't ask for the removed wine again on coming back to the tab while Wines loads", async () => {
    // given
    const { user, account, path } = await openWine();
    removes(path);
    const lists = answerOnRelease("get", `/accounts/${account.id}/cellar/wines`, aPageOf([]));
    let isListAsked = false;
    let isWineAskedAgain = false;
    api.use(lists.handler);
    const dialog = await askToRemove(user);
    const record = ({ request }: { request: Request }) => {
      const { pathname } = new URL(request.url);
      if (pathname === new URL(`${API_URL}/accounts/${account.id}/cellar/wines`).pathname) {
        isListAsked = true;
      }
      if (request.method === "GET" && pathname === new URL(`${API_URL}${path}`).pathname) {
        isWineAskedAgain = true;
      }
    };
    api.events.on("request:start", record);
    onTestFinished(() => void api.events.removeListener("request:start", record));
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(isListAsked).toBe(true));

    // when
    comeBackToTheTabLater();

    // then
    lists.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(isWineAskedAgain).toBe(false);
  });

  it("goes to Wines without asking about unsaved changes once the wine is removed", async () => {
    // given
    const { user, account, path } = await openWine();
    removes(path);
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    await user.type(await screen.findByLabelText("Region"), " Superior");

    // when
    const dialog = await askToRemove(user);
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("says it couldn't remove the wine, with the reference, when the removal fails", async () => {
    // given
    const { user, path } = await openWine();
    api.use(
      refuse("delete", path, 500, "server.error", { traceId: "9a01bc33c5e74a8b9d0f1e2a3b4c5d6f" }),
    );
    const dialog = await askToRemove(user);

    // when
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(await screen.findByText("Couldn't remove the wine. Try again.")).toBeDefined();
    expect(screen.getByText("9a01bc33")).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeDefined();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("loads the wine again, keeping what was typed, when removing finds it changed elsewhere", async () => {
    // given
    const { user, wine, path } = await openWine();
    await user.type(await screen.findByLabelText("Region"), " Superior");
    api.use(
      refuse("delete", path, 409, "conflict.stale"),
      answer("get", path, { ...wine, producer: "Niepoort", version: wine.version + 1 }),
    );
    const dialog = await askToRemove(user);

    // when
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Niepoort Reserva 2019" }),
    ).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Region").value).toBe("Douro Superior");
  });

  it("says the wine was removed when it's gone on removing", async () => {
    // given
    const { user, account, path } = await openWine();
    const dialog = await askToRemove(user);
    api.use(
      refuse("delete", path, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])),
    );

    // when
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(await screen.findByRole("heading", { name: "This wine was removed." })).toBeDefined();
  });

  it("has no menu without the permission to remove the wine", async () => {
    // given
    const owner = anOwnerWithout(["cellar:wines:remove"], { products: ["cellar"] });
    const [account] = owner.accounts;
    const wine = aWine(crasto);
    const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
    api.use(answer("get", path, wine));

    // when
    renderRoute(path, { as: owner });

    // then
    expect(await screen.findByLabelText("Producer")).toBeDefined();
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  });

  it("names what a draft is missing, and holds Publish off until it's saved complete", async () => {
    // when
    await openWine(aWine({ ...crasto, missing: ["producer", "alcohol", "offers"] }));

    // then
    expect(
      await screen.findByText("To publish, add the producer, the alcohol and a format."),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Publish" }).hasAttribute("disabled")).toBe(true);
  });

  it("publishes a complete draft with the version in the cache, and shows it published", async () => {
    // given
    const { user, account, wine, path } = await openWine(aWine(complete));
    const sent = publishes(path, wine);
    answerWines(account.id);

    // when
    await user.click(await screen.findByRole("button", { name: "Publish" }));

    // then
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeDefined();
    expect(screen.getByText("Published")).toBeDefined();
    expect(screen.queryByText("Not published yet")).toBeNull();
    expect(sent).toEqual([{ version: wine.version }]);
  });

  it("holds Publish, with a spinner, until the wine is published", async () => {
    // given
    const { user, account, wine, path } = await openWine(aWine(complete));
    const publishing = answerOnRelease("put", `${path}/published`, {
      ...wine,
      status: "PUBLISHED",
      version: wine.version + 1,
    });
    api.use(publishing.handler);
    answerWines(account.id);

    // when
    await user.click(await screen.findByRole("button", { name: "Publish" }));

    // then
    const button = screen.getByRole("button", { name: "Publish" });
    expect(button.hasAttribute("disabled")).toBe(true);
    await waitFor(() => expect(button.querySelector("[data-slot=spinner]")).not.toBeNull());
    publishing.release();
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeDefined();
  });

  it("waits to save the form until Publish has answered, then sends its version", async () => {
    // given
    const { user, account, wine, path } = await openWine(aWine(complete));
    const publishing = answerOnRelease("put", `${path}/published`, {
      ...wine,
      status: "PUBLISHED",
      version: wine.version + 1,
    });
    api.use(publishing.handler);
    answerWines(account.id);
    const sent = recordChanges(account.id, wine);
    await user.click(await screen.findByRole("button", { name: "Publish" }));
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await delay(50);
    expect(sent).toEqual([]);
    publishing.release();

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.version).toBe(wine.version + 1);
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("asks to save unsaved changes before publishing, and publishes nothing on Cancel", async () => {
    // given
    const { user, path, wine } = await openWine(aWine(complete));
    const sent = publishes(path, wine);
    await user.type(await screen.findByLabelText("Region"), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Save your changes before publishing?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);
    expect(screen.getByLabelText<HTMLInputElement>("Region").value).toBe("Douro Superior");
  });

  it("saves, then publishes with the saved version, holding the dialog until both answer", async () => {
    // given
    const { user, account, wine, path } = await openWine(aWine(complete));
    const saves = recordChanges(account.id, wine);
    const publishing = answerOnRelease("put", `${path}/published`, {
      ...wine,
      region: "Douro Superior",
      status: "PUBLISHED",
      version: wine.version + 2,
    });
    api.use(publishing.handler);
    answerWines(account.id);
    await user.type(await screen.findByLabelText("Region"), " Superior");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Save your changes before publishing?",
    });

    // when
    await user.click(within(dialog).getByRole("button", { name: "Save and publish" }));

    // then
    await expect.poll(() => saves.map(({ region }) => region)).toEqual(["Douro Superior"]);
    await waitFor(() =>
      expect(
        within(dialog)
          .getByRole("button", { name: "Save and publish" })
          .querySelector("[data-slot=spinner]"),
      ).not.toBeNull(),
    );
    expect(within(dialog).getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(
      true,
    );
    publishing.release();
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("publishes with the version the save answered", async () => {
    // given
    const { user, account, wine, path } = await openWine(aWine(complete));
    recordChanges(account.id, wine);
    const sent = publishes(path, wine);
    answerWines(account.id);
    await user.type(await screen.findByLabelText("Region"), " Superior");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    // when
    await user.click(await screen.findByRole("button", { name: "Save and publish" }));

    // then
    expect(await screen.findByRole("button", { name: "Unpublish" })).toBeDefined();
    expect(sent).toEqual([{ version: wine.version + 1 }]);
  });

  it("closes the dialog and publishes nothing when the save is refused", async () => {
    // given
    const { user, wine, path } = await openWine(aWine(complete));
    const sent = publishes(path, wine);
    await user.clear(await screen.findByLabelText("Price"));
    await user.click(screen.getByRole("button", { name: "Publish" }));

    // when
    await user.click(await screen.findByRole("button", { name: "Save and publish" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByText("Enter the price.")).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Price")));
    expect(sent).toEqual([]);
    expect(screen.getByText("Draft")).toBeDefined();
  });

  it("says it couldn't publish the wine, with the reference, when publishing fails", async () => {
    // given
    const { user, path } = await openWine(aWine(complete));
    api.use(
      refuse("put", `${path}/published`, 500, "server.error", {
        traceId: "9a01bc33c5e74a8b9d0f1e2a3b4c5d6f",
      }),
    );

    // when
    await user.click(await screen.findByRole("button", { name: "Publish" }));

    // then
    expect(await screen.findByText("Couldn't publish the wine. Try again.")).toBeDefined();
    expect(screen.getByText("9a01bc33")).toBeDefined();
    expect(screen.getByText("Draft")).toBeDefined();
  });

  it("names what's missing, from the wine loaded again, when publishing is refused as incomplete", async () => {
    // given
    const { user, wine, path } = await openWine(aWine(complete));
    const publish = await screen.findByRole("button", { name: "Publish" });
    api.use(
      refuse("put", `${path}/published`, 422, "cellar.wine.incomplete", {
        params: { missing: ["alcohol"] },
      }),
      answer("get", path, { ...wine, alcohol: null, missing: ["alcohol"], version: 5 }),
    );

    // when
    await user.click(publish);

    // then
    expect(await screen.findByText("To publish, add the alcohol.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Publish" }).hasAttribute("disabled")).toBe(true);
  });

  it("loads the wine again, with the toast, when publishing finds it changed elsewhere", async () => {
    // given
    const { user, wine, path } = await openWine(aWine(complete));
    api.use(
      refuse("put", `${path}/published`, 409, "conflict.stale"),
      answer("get", path, { ...wine, producer: "Niepoort", version: wine.version + 1 }),
    );

    // when
    await user.click(await screen.findByRole("button", { name: "Publish" }));

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Niepoort Reserva 2019" }),
    ).toBeDefined();
  });

  it("waits to save the form until Unpublish has answered, then sends its version", async () => {
    // given
    const { user, account, wine, path } = await openWine(
      aWine({ ...complete, status: "PUBLISHED" }),
    );
    const unpublishing = answerOnRelease("delete", `${path}/published`, {
      ...wine,
      status: "DRAFT",
      version: wine.version + 1,
    });
    api.use(unpublishing.handler);
    answerWines(account.id);
    const sent = recordChanges(account.id, wine);
    await user.click(await screen.findByRole("button", { name: "Unpublish" }));
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await delay(50);
    expect(sent).toEqual([]);
    unpublishing.release();

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.version).toBe(wine.version + 1);
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("unpublishes a published wine with the version in the cache, back to a draft", async () => {
    // given
    const { user, account, wine, path } = await openWine(
      aWine({ ...complete, status: "PUBLISHED" }),
    );
    const sent = unpublishes(path, wine);
    answerWines(account.id);

    // when
    await user.click(await screen.findByRole("button", { name: "Unpublish" }));

    // then
    expect(await screen.findByRole("button", { name: "Publish" })).toBeDefined();
    expect(screen.getByText("Draft")).toBeDefined();
    expect(sent).toEqual([`?version=${wine.version}`]);
  });

  it("says it couldn't unpublish the wine, with the reference, when unpublishing fails", async () => {
    // given
    const { user, path } = await openWine(aWine({ ...complete, status: "PUBLISHED" }));
    api.use(
      refuse("delete", `${path}/published`, 500, "server.error", {
        traceId: "9a01bc33c5e74a8b9d0f1e2a3b4c5d6f",
      }),
    );

    // when
    await user.click(await screen.findByRole("button", { name: "Unpublish" }));

    // then
    expect(await screen.findByText("Couldn't unpublish the wine. Try again.")).toBeDefined();
    expect(screen.getByText("9a01bc33")).toBeDefined();
  });

  it("loads the wine again, with the toast, when unpublishing finds it changed elsewhere", async () => {
    // given
    const { user, wine, path } = await openWine(aWine({ ...complete, status: "PUBLISHED" }));
    api.use(
      refuse("delete", `${path}/published`, 409, "conflict.stale"),
      answer("get", path, { ...wine, producer: "Niepoort", version: wine.version + 1 }),
    );

    // when
    await user.click(await screen.findByRole("button", { name: "Unpublish" }));

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Niepoort Reserva 2019" }),
    ).toBeDefined();
  });

  it("says the wine was removed when it's gone on publishing", async () => {
    // given
    const { user, account, path } = await openWine(aWine(complete));
    const publish = await screen.findByRole("button", { name: "Publish" });
    api.use(
      refuse("put", `${path}/published`, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])),
    );

    // when
    await user.click(publish);

    // then
    expect(await screen.findByRole("heading", { name: "This wine was removed." })).toBeDefined();
  });

  it.each([
    ["DRAFT", "Publish", "cellar:wines:publish"],
    ["PUBLISHED", "Unpublish", "cellar:wines:unpublish"],
  ] as const)(
    "has no button for a %s wine without %s's permission",
    async (status, button, permission) => {
      // given
      const owner = anOwnerWithout([permission], { products: ["cellar"] });
      const [account] = owner.accounts;
      const wine = aWine({ ...complete, status });
      const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
      api.use(answer("get", path, wine));

      // when
      renderRoute(path, { as: owner });

      // then
      expect(await screen.findByLabelText("Producer")).toBeDefined();
      expect(screen.queryByRole("button", { name: button })).toBeNull();
    },
  );

  it.each([
    ["publishing", "DRAFT", "Publish"],
    ["unpublishing", "PUBLISHED", "Unpublish"],
  ] as const)("saves a change without a conflict after %s", async (_, status, button) => {
    // given
    const { user, account, wine, path } = await openWine(aWine({ ...complete, status }));
    const changed = {
      ...wine,
      status: status === "DRAFT" ? "PUBLISHED" : "DRAFT",
      version: wine.version + 1,
    };
    api.use(answer(status === "DRAFT" ? "put" : "delete", `${path}/published`, changed));
    answerWines(account.id);
    const saves = recordChanges(account.id, changed as WineResponse);
    await user.click(await screen.findByRole("button", { name: button }));
    await screen.findByRole("button", { name: button === "Publish" ? "Unpublish" : "Publish" });
    await user.type(screen.getByLabelText("Region"), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => saves.map(({ version }) => version)).toEqual([wine.version + 1]);
  });

  it.each([
    ["DRAFT", "Publish"],
    ["PUBLISHED", "Unpublish"],
  ] as const)("holds the button of a %s wine, %s, while the form saves", async (status, button) => {
    // given
    const { user, account, wine, path } = await openWine(aWine({ ...complete, status }));
    const saving = answerOnRelease("put", path, {
      ...wine,
      region: "Douro Superior",
      version: wine.version + 1,
    });
    api.use(saving.handler);
    answerWines(account.id);
    await user.type(await screen.findByLabelText("Region"), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() =>
      expect(screen.getByRole("button", { name: button }).hasAttribute("disabled")).toBe(true),
    );
    saving.release();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: button }).hasAttribute("disabled")).toBe(false),
    );
  });
});
