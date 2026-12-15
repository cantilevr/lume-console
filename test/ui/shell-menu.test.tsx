import "./control-height";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DropdownMenu, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import {
  ShellIdentity,
  ShellIdentityButton,
  ShellMenuContent,
  ShellMenuExternalLink,
  ShellMenuHeading,
  ShellMenuIdentity,
  ShellMenuLink,
} from "@/ui/shell-menu";
import { SidebarProvider } from "@/ui/sidebar";

describe("The shell's menus", () => {
  it("shows an identity as a label, not a button", () => {
    // when
    render(
      <SidebarProvider>
        <ShellIdentity media="CF" name="Casa Ferreira" detail="Cellar, Menu" />
      </SidebarProvider>,
    );

    // then
    expect(screen.getByText("Casa Ferreira")).toBeDefined();
    expect(screen.getByText("Cellar, Menu")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens a menu from an identity's button, with its heading, identity and links", () => {
    // when
    render(
      <SidebarProvider>
        <DropdownMenu open>
          <DropdownMenuTrigger asChild>
            <ShellIdentityButton
              media="AF"
              name="Ana Ferreira"
              detail="ana@casaferreira.pt"
              opensMenu
            />
          </DropdownMenuTrigger>
          <ShellMenuContent align="end">
            <ShellMenuHeading>Your accounts</ShellMenuHeading>
            <ShellMenuIdentity media="AF" name="Ana Ferreira" detail="ana@casaferreira.pt" />
            <ShellMenuLink icon={null} label="All accounts" link={<a href="#accounts" />} />
          </ShellMenuContent>
        </DropdownMenu>
      </SidebarProvider>,
    );

    // then
    expect(
      screen
        .getByRole("button", { name: /Ana Ferreira/, hidden: true })
        .getAttribute("aria-expanded"),
    ).toBe("true");
    expect(screen.getByText("Your accounts")).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "All accounts" }).getAttribute("href")).toBe(
      "#accounts",
    );
    expect(screen.getByRole("menu").textContent).toContain("ana@casaferreira.pt");
  });

  it("opens an external item's address in a new tab", () => {
    // when
    render(
      <SidebarProvider>
        <DropdownMenu open>
          <DropdownMenuTrigger>You</DropdownMenuTrigger>
          <ShellMenuContent align="end">
            <ShellMenuExternalLink href="https://lumeserve.com/en/terms">
              Terms of service
            </ShellMenuExternalLink>
          </ShellMenuContent>
        </DropdownMenu>
      </SidebarProvider>,
    );

    // then
    const item = screen.getByRole("menuitem", { name: "Terms of service" });
    expect(item.getAttribute("href")).toBe("https://lumeserve.com/en/terms");
    expect(item.getAttribute("target")).toBe("_blank");
    expect(item.getAttribute("rel")).toBe("noreferrer");
  });

  it("leaves out an identity's detail when it has none", () => {
    // when
    render(
      <SidebarProvider>
        <ShellIdentityButton media="T" name="Tasca" />
      </SidebarProvider>,
    );

    // then
    expect(screen.getByRole("button").textContent).toBe("TTasca");
  });
});
