import "@/ui/index.css";
import { breakpoint } from "@cantilevr/lume-tokens";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { FieldColumns } from "@/ui/field-columns";
import { RepeatedRow, RepeatedRowField, RepeatedRows } from "@/ui/repeated-rows";
import { Sidebar, SidebarContent, SidebarProvider } from "@/ui/sidebar";

function pixelsOf(rem: string) {
  return parseFloat(rem) * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

function eitherSideOf(rem: string) {
  const at = pixelsOf(rem);
  return [
    { width: at - 1, isPast: false },
    { width: at, isPast: true },
  ];
}

describe("Breakpoints", () => {
  it.each(eitherSideOf(breakpoint.sm))(
    "at $width px, applies sm: styles: $isPast",
    async ({ width, isPast }) => {
      // given
      await page.viewport(width, 800);

      // when
      render(
        <RepeatedRows addLabel="Add a format" onAdd={() => {}}>
          <RepeatedRow removeLabel="Remove" onRemove={() => {}}>
            <RepeatedRowField width="medium">
              <p>Size</p>
            </RepeatedRowField>
          </RepeatedRow>
        </RepeatedRows>,
      );

      // then
      const field = screen.getByText("Size").parentElement as HTMLElement;
      const row = field.parentElement as HTMLElement;
      expect(field.getBoundingClientRect().width < row.getBoundingClientRect().width).toBe(isPast);
    },
  );

  it.each(eitherSideOf(breakpoint.md))(
    "at $width px, applies md: styles: $isPast",
    async ({ width, isPast }) => {
      // given
      await page.viewport(width, 800);

      // when
      render(
        <FieldColumns>
          <p>Photo</p>
          <p>Technical sheet</p>
        </FieldColumns>,
      );

      // then
      const photo = screen.getByText("Photo").getBoundingClientRect();
      const sheet = screen.getByText("Technical sheet").getBoundingClientRect();
      expect(photo.top === sheet.top).toBe(isPast);
    },
  );

  it.each(eitherSideOf(breakpoint.md))(
    "at $width px, shows the sidebar beside the page: $isPast",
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
