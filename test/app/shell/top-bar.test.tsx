import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../builders/account";
import { anOwner } from "../../builders/people";
import { aWine } from "../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function breadcrumb() {
  return within(await screen.findByRole("navigation", { name: "breadcrumb" }));
}

describe("The top bar", () => {
  it("shows the account, linking to its home, then the home", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira" });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    const where = await breadcrumb();
    expect(where.getByRole("link", { name: "Casa Ferreira" }).getAttribute("href")).toBe(
      `/accounts/${account.id}`,
    );
    expect(where.getByText("Home").getAttribute("aria-current")).toBe("page");
  });

  it("shows Settings, not a link, then Details, on the details", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira" });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/settings/details`, { as: owner });

    // then
    const where = await breadcrumb();
    expect(where.getByText("Settings").closest("a")).toBeNull();
    expect(where.getByText("Details").getAttribute("aria-current")).toBe("page");
    expect(where.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Casa Ferreira",
      "Settings",
      "Details",
    ]);
  });

  it("shows Cellar, not a link, then Wines, on Wines", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira", products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const where = await breadcrumb();
    expect((await where.findByText("Wines")).getAttribute("aria-current")).toBe("page");
    expect(where.getByText("Cellar").closest("a")).toBeNull();
    expect(where.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Casa Ferreira",
      "Cellar",
      "Wines",
    ]);
  });

  it("shows Cellar, then Wines, linking to Wines, then Add a wine, on Add a wine", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira", products: ["cellar"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/new`, { as: owner });

    // then
    const where = await breadcrumb();
    expect((await where.findByText("Add a wine")).getAttribute("aria-current")).toBe("page");
    expect(where.getByRole("link", { name: "Wines" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines`,
    );
    expect(where.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Casa Ferreira",
      "Cellar",
      "Wines",
      "Add a wine",
    ]);
  });

  it("shows Cellar, then Wines, linking to Wines, then the wine, on a wine", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira", products: ["cellar"] });
    const [account] = owner.accounts;
    const wine = aWine({ producer: "Quinta do Crasto", name: { pt: "Reserva" }, vintage: 2019 });
    api.use(answer("get", `/accounts/${account.id}/cellar/wines/${wine.id}`, wine));

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/${wine.id}`, { as: owner });

    // then
    const where = await breadcrumb();
    expect(
      (await where.findByText("Quinta do Crasto Reserva 2019")).getAttribute("aria-current"),
    ).toBe("page");
    expect(where.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Casa Ferreira",
      "Cellar",
      "Wines",
      "Quinta do Crasto Reserva 2019",
    ]);
  });
});
