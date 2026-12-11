import type { ChangeWineRequest, WineResponse } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, apiUrl, refuse } from "@/platform/testing/api";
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
      id: crypto.randomUUID(),
      volumeMl: 750,
      units: 1,
      price: { cents: 1250, currency: "EUR" as const },
      label: null,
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
    http.put(`${apiUrl}/accounts/${accountId}/cellar/wines/${wine.id}`, async ({ request }) => {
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
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);
  let isHeld = false;
  api.use(
    http.delete(`${apiUrl}${path}`, async ({ request }) => {
      sent.push(new URL(request.url).search);
      if (isHeld) await released;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return {
    sent,
    hold: () => (isHeld = true),
    release,
  };
}

async function askToRemove(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "More" }));
  await user.click(await screen.findByRole("menuitem", { name: "Remove" }));
  return screen.findByRole("alertdialog", { name: "Remove this wine?" });
}

describe("A wine", () => {
  it("shows its header and its form, filled in", async () => {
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

  it("saves the whole wine, each format keeping its id, with the version it opened with, and shows the answer", async () => {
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
            id: wine.offers[0].id,
            volumeMl: 750,
            units: 1,
            price: { cents: 1400, currency: "EUR" },
            label: null,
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
    const removal = removes(path);
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    const dialog = await askToRemove(user);
    expect(
      within(dialog).getByText("Its photo and technical sheet go with it. This can't be undone."),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
    expect(await screen.findByText("Wine removed.")).toBeDefined();
    expect(removal.sent).toEqual([`?version=${wine.version}`]);
    expect(screen.queryByText("Quinta do Crasto Reserva 2019")).toBeNull();
  });

  it("keeps the wine when you cancel removing it", async () => {
    // given
    const { user, path } = await openWine();
    const removal = removes(path);
    const dialog = await askToRemove(user);

    // when
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(removal.sent).toEqual([]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeDefined();
  });

  it("holds the dialog open, with a spinner, until the removal answers", async () => {
    // given
    const { user, account, path } = await openWine();
    const removal = removes(path);
    removal.hold();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    const dialog = await askToRemove(user);
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // when
    await user.keyboard("{Escape}");

    // then
    expect(within(dialog).getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(
      true,
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Remove" }).querySelector("[data-slot=spinner]"),
      ).not.toBeNull(),
    );
    removal.release();
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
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
});
