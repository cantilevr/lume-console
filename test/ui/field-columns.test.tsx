import "@/ui/index.css";
import { breakpoint } from "@cantilevr/lume-tokens";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { eitherSideOf } from "./breakpoints";
import { FieldColumns } from "@/ui/field-columns";

describe("FieldColumns", () => {
  it.each([
    [1024, "side by side"],
    [375, "one under the other"],
  ])("at %ipx, puts its fields %s", async (width) => {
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
    expect(photo.top === sheet.top).toBe(width === 1024);
  });

  it.each(eitherSideOf(breakpoint.md))(
    "at $width px, puts its fields side by side: $isPast",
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
});
