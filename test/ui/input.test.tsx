import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { Input } from "@/ui/input";

describe.each(pointers)("Input with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<Input aria-label="Name" />);

    // then
    expect(heightOf(screen.getByRole("textbox"))).toBe(height);
  });
});
