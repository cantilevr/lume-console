import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../../../../builders/people";
import { renderRoute } from "@/platform/testing/render-route";

describe("Cellar's route", () => {
  it("opens with Cellar on and cellar:wines:list held", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;

    // when
    const { router } = renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(router.state.matches.every((match) => match.status === "success")).toBe(true);
    const where = within(screen.getByRole("navigation", { name: "breadcrumb" }));
    expect(where.getByText("Cellar").getAttribute("aria-current")).toBe("page");
    expect(within(screen.getByRole("main")).queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("heading", { name: "No access" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Cellar isn't on" })).toBeNull();
    expect(document.title).toBe(`Cellar · ${account.name} · lume`);
  });

  it("shows Product off, in the shell, while Cellar is off", async () => {
    // given
    const owner = anOwner({ products: ["menu"] });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "Cellar isn't on" })).toBeDefined();
    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeDefined();
  });

  it("shows No access with Cellar on but without cellar:wines:list", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    account.permissions = account.permissions.filter((held) => held !== "cellar:wines:list");

    // when
    renderRoute(`/accounts/${account.id}/cellar`, { as: owner });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
  });
});
