import { breakpoint } from "@cantilevr/lume-tokens";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { eitherSideOf } from "./breakpoints";
import { heightOf, pointers, setPointer, widthOf } from "./control-height";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/ui/sidebar";

function centreOf(element: Element) {
  const box = element.getBoundingClientRect();
  return box.top + box.height / 2;
}

describe.each(pointers)("Sidebar with a $pointer", ({ pointer, height }) => {
  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  it(`gives its menu buttons and its input ${height}px of height`, () => {
    // given
    setPointer(pointer);

    // when
    render(
      <SidebarProvider>
        <SidebarInput aria-label="Search" />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="sm">Home</SidebarMenuButton>
            <SidebarMenuSub>
              <SidebarMenuSubItem>
                <SidebarMenuSubButton href="#details" size="sm">
                  Details
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            </SidebarMenuSub>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarProvider>,
    );

    // then
    const controls = [
      screen.getByRole("textbox"),
      screen.getByRole("button", { name: "Home" }),
      screen.getByRole("link", { name: "Details" }),
    ];
    expect(controls.map(heightOf)).toEqual(controls.map(() => height));
  });

  it(`makes its actions ${height}px square, centred on what they act on`, () => {
    // given
    setPointer(pointer);

    // when
    render(
      <SidebarProvider>
        <SidebarGroup>
          <SidebarGroupLabel>Settings</SidebarGroupLabel>
          <SidebarGroupAction aria-label="Add" />
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>Home</SidebarMenuButton>
              <SidebarMenuAction aria-label="More" />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarProvider>,
    );

    // then
    const groupAction = screen.getByRole("button", { name: "Add" });
    const menuAction = screen.getByRole("button", { name: "More" });
    const menuButton = screen.getByRole("button", { name: "Home" });
    const label = screen.getByText("Settings");
    expect([heightOf(groupAction), widthOf(groupAction)]).toEqual([height, height]);
    expect([heightOf(menuAction), widthOf(menuAction)]).toEqual([height, height]);
    expect(centreOf(menuAction)).toBe(centreOf(menuButton));
    expect(centreOf(groupAction)).toBe(centreOf(label));
  });

  it(`keeps a collapsed menu button ${height}px square, inside the sidebar`, () => {
    // given
    setPointer(pointer);

    // when
    render(
      <SidebarProvider defaultOpen={false}>
        <Sidebar collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton aria-label="Home" />
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>,
    );

    // then
    const button = screen.getByRole("button", { name: "Home" });
    const sidebar = document.querySelector('[data-slot="sidebar-inner"]') as Element;
    expect([heightOf(button), widthOf(button)]).toEqual([height, height]);
    expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(
      sidebar.getBoundingClientRect().right,
    );
  });
});

describe("Sidebar", () => {
  it.each(eitherSideOf(breakpoint.md))(
    "at $width px, shows itself beside the page rather than as a sheet: $isPast",
    async ({ width, isPast }) => {
      // given
      await page.viewport(width, 800);

      // when
      render(
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>The navigation</SidebarContent>
          </Sidebar>
        </SidebarProvider>,
      );

      // then
      await expect
        .poll(() => document.querySelector('[data-slot="sidebar"][data-state]') !== null)
        .toBe(isPast);
    },
  );
});
