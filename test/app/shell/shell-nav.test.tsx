import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../builders/people";
import { renderRoute } from "@/platform/testing/render-route";

function sidebarLink(name: string) {
  return screen
    .getAllByRole("link", { name })
    .find((link) => link.dataset.sidebar?.startsWith("menu")) as HTMLElement;
}

describe("The sidebar's links", () => {
  it("marks Home as where you are on the home", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account.id}`, { as: owner });

    // then
    await screen.findAllByRole("link", { name: "Home" });
    expect(sidebarLink("Home").dataset.active).toBe("true");
    expect(sidebarLink("Details").dataset.active).toBe("false");
  });

  it("opens the details from Settings, and marks them as where you are", async () => {
    // given
    const user = userEvent.setup();
    const owner = anOwner();
    const [account] = owner.accounts;
    const { router } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await screen.findAllByRole("link", { name: "Home" });

    // when
    await user.click(sidebarLink("Details"));

    // then
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/accounts/${account.id}/settings/details`),
    );
    expect(sidebarLink("Details").dataset.active).toBe("true");
    expect(sidebarLink("Home").dataset.active).toBe("false");
  });
});
