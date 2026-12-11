import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SheetField } from "@/features/cellar/components/sheet-field";

describe("SheetField", () => {
  it("says the technical sheet is not set", () => {
    // when
    render(<SheetField />);

    // then
    expect(screen.getByRole("group", { name: "Technical sheet" }).textContent).toBe(
      "Technical sheetNot set",
    );
  });
});
