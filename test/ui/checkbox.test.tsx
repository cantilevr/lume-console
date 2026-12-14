import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { CheckboxOption } from "@/ui/checkbox";

describe("CheckboxOption", () => {
  it("is a checkbox named by its label", () => {
    // when
    render(<CheckboxOption label="English" checked />);

    // then
    expect(screen.getByRole("checkbox", { name: "English", checked: true })).toBeDefined();
  });

  it("is ticked by clicking its label", async () => {
    // given
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<CheckboxOption label="English" checked={false} onCheckedChange={onCheckedChange} />);

    // when
    await user.click(screen.getByText("English"));

    // then
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe.each(pointers)("CheckboxOption with a $pointer", ({ pointer, height }) => {
  it(`is a row ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<CheckboxOption label="English" />);

    // then
    expect(heightOf(screen.getByRole("group"))).toBe(height);
  });
});
