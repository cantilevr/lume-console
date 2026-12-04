import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { HomeSkeleton } from "@/features/account";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { renderRoute } from "@/platform/testing/render-route";

describe("Home", () => {
  it("shows an owner the account's logo, name, Edit details and summary", async () => {
    // given
    const owner = anOwner({ name: "Casa Ferreira", logoUrl: null });
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account?.id}`, { as: owner });

    // then
    const main = await screen.findByRole("main");
    expect(
      await within(main).findByRole("heading", { level: 1, name: "Casa Ferreira" }),
    ).toBeDefined();
    expect(within(main).getByText("CF")).toBeDefined();
    expect(within(main).getByRole("link", { name: "Edit details" })).toBeDefined();
    expect(within(main).getByText("+351 912 345 678")).toBeDefined();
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
    expect(screen.getByText("+351 912 345 678")).toBeDefined();
    expect(screen.queryByRole("link", { name: "Edit details" })).toBeNull();
  });

  it("goes to the details page from Edit details", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    const { router } = renderRoute(`/accounts/${account?.id}`, { as: owner });

    // when
    await user.click(await screen.findByRole("link", { name: "Edit details" }));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account?.id}/settings/details`),
    );
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const account = anAccount({ name: "Casa Ferreira", permissions: ["account:details:change"] });

    // when
    renderRoute(`/accounts/${account.id}`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("link", { name: "Editar detalhes" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Início · Casa Ferreira · lume"));
  });

  it("has a skeleton of its header and summary", () => {
    // when
    render(<HomeSkeleton />);

    // then
    expect(document.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });
});
