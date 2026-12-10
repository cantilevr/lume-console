import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../builders/people";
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

  it("shows Cellar as where you are on Cellar", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira", products: ["cellar"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    const where = await breadcrumb();
    expect(await where.findByText("Cellar")).toBeDefined();
    expect(where.getByText("Cellar").getAttribute("aria-current")).toBe("page");
    expect(where.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Casa Ferreira",
      "Cellar",
    ]);
  });
});
