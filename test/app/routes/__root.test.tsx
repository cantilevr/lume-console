import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { aPerson } from "../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { renderRoute } from "@/platform/testing/render-route";

describe("the root route", () => {
  it("shows Page not found at an address that isn't a page", async () => {
    // when
    renderRoute("/no-such-page");

    // then
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeDefined();
    expect(screen.getByText("There's no page at this address.")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("goes to lume from Page not found", async () => {
    // given
    const user = userEvent.setup();
    const { router } = renderRoute("/no-such-page", { as: aPerson() });

    // when
    await user.click(await screen.findByRole("link", { name: "Go to lume" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });
});
