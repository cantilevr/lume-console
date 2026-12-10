import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { Textarea } from "@/ui/textarea";

describe.each(pointers)("Textarea with a $pointer", ({ pointer, height }) => {
  it(`is at least ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<Textarea aria-label="Tasting notes" />);

    // then
    expect(heightOf(screen.getByRole("textbox"))).toBeGreaterThanOrEqual(height);
  });
});
