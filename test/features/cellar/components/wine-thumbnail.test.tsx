import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../builders/account";
import { anOwner } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("WineThumbnail", () => {
  it("shows a bottle on a muted square for a wine with no photo", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const [account] = owner.accounts;
    api.use(
      answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([aWine({ photoUrl: null })])),
    );

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines`, { as: owner });

    // then
    const [, row] = within(await screen.findByRole("table")).getAllByRole("row");
    const thumbnail = row.querySelector("[data-slot=thumbnail]");
    expect(thumbnail?.querySelector("svg.lucide-wine")).not.toBeNull();
    expect(thumbnail?.querySelector("img")).toBeNull();
    expect(thumbnail?.className).toContain("bg-muted");
  });
});
