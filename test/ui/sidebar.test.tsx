import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, usePointer } from "./control-height";
import {
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/ui/sidebar";

describe.each(pointers)("Sidebar with a $pointer", ({ pointer, height }) => {
  it(`gives its menu buttons and its input ${height}px of height`, () => {
    // given
    usePointer(pointer);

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
});
