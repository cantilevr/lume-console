import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageMessage } from "@/ui/page-message";

describe("PageMessage", () => {
  it("shows its title as a heading, its description, action and footer", () => {
    // when
    render(
      <PageMessage
        icon={null}
        title="Page not found"
        description="There's no page at this address."
        action={<button>Go to lume</button>}
        footer="Reference: 4bf92f35"
      />,
    );

    // then
    expect(screen.getByRole("heading", { level: 2, name: "Page not found" })).toBeDefined();
    expect(screen.getByText("There's no page at this address.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Go to lume" })).toBeDefined();
    expect(screen.getByText("Reference: 4bf92f35")).toBeDefined();
  });

  it("fills the screen as the page's main content when asked", () => {
    // when
    render(<PageMessage fillsScreen icon={null} title="Couldn't reach lume" />);

    // then
    expect(screen.getByRole("main").getBoundingClientRect().height).toBe(window.innerHeight);
    expect(screen.getByRole("heading", { level: 1, name: "Couldn't reach lume" })).toBeDefined();
  });

  it("stays within its area otherwise", () => {
    // when
    render(<PageMessage icon={null} title="This page couldn't load." />);

    // then
    expect(screen.queryByRole("main")).toBeNull();
  });

  it("makes its title the page's heading within its area when it's the page's title", () => {
    // when
    render(<PageMessage isPageTitle icon={null} title="No access to this account" />);

    // then
    expect(screen.queryByRole("main")).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: "No access to this account" }),
    ).toBeDefined();
  });
});
