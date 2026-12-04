import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { setPointer } from "./control-height";
import { AppShell, ShellNavLink, ShellNavSection, ShellNavSubLink } from "@/ui/app-shell";

function Shell({ placeKey = "/home" }: { placeKey?: string }) {
  return (
    <AppShell
      placeKey={placeKey}
      header="The account"
      nav={
        <>
          <ShellNavLink icon={null} label="Home" isActive link={<a href="#home" />} />
          <ShellNavSection icon={null} label="Settings">
            <ShellNavSubLink label="Details" isActive={false} link={<a href="#details" />} />
          </ShellNavSection>
        </>
      }
      footer="You"
      topBar="Where you are"
      toggleLabel="Show or hide the menu"
      sidebarLabel="Menu"
    >
      The page
    </AppShell>
  );
}

function sidebarState() {
  return document.querySelector('[data-slot="sidebar"]')?.getAttribute("data-state");
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  document.cookie = "sidebar_state=; max-age=0; path=/";
});

describe("AppShell", () => {
  it("draws its slots: the sidebar's header, nav and footer, the top bar and the page", () => {
    // when
    render(<Shell />);

    // then
    for (const text of ["The account", "You", "Where you are", "The page"]) {
      expect(screen.getByText(text)).toBeDefined();
    }
    expect(screen.getByRole("link", { name: "Home" }).dataset.active).toBe("true");
    expect(screen.getByRole("link", { name: "Details" }).dataset.active).toBe("false");
    expect(screen.getByRole("main").textContent).toContain("The page");
    expect(screen.getByRole("navigation").textContent).toContain("The account");
  });

  it("starts open with a mouse", () => {
    // given
    setPointer("mouse");

    // when
    render(<Shell />);

    // then
    expect(sidebarState()).toBe("expanded");
  });

  it("starts collapsed to its icons on a touch screen", () => {
    // given
    setPointer("touch");

    // when
    render(<Shell />);

    // then
    expect(sidebarState()).toBe("collapsed");
  });

  it("keeps the choice you made, over the pointer", async () => {
    // given
    setPointer("mouse");
    const { unmount } = render(<Shell />);
    screen.getAllByRole("button", { name: "Show or hide the menu" })[0].click();
    unmount();

    // when
    render(<Shell />);

    // then
    expect(sidebarState()).toBe("collapsed");
  });

  it("names its toggle in the app's words", () => {
    // when
    render(<Shell />);

    // then
    expect(screen.getAllByRole("button", { name: "Show or hide the menu" }).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByRole("button", { name: "Toggle Sidebar" })).toBeNull();
  });

  it("closes on a phone when you move to another page", async () => {
    // given
    await page.viewport(375, 800);
    const { rerender } = render(<Shell />);
    screen.getAllByRole("button", { name: "Show or hide the menu" })[0].click();
    await expect.poll(() => screen.queryByRole("dialog")).not.toBeNull();

    // when
    rerender(<Shell placeKey="/details" />);

    // then
    await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
  });

  it("names the sheet a phone shows, and makes it the navigation", async () => {
    // given
    await page.viewport(375, 800);
    render(<Shell />);

    // when
    screen.getAllByRole("button", { name: "Show or hide the menu" })[0].click();

    // then
    const sheet = await screen.findByRole("dialog", { name: "Menu" });
    expect(sheet.querySelector('[role="navigation"]')?.textContent).toContain("The account");
  });
});
