import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";

describe.each(pointers)("Select with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(
      <Select value="750">
        <SelectTrigger aria-label="Size">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="750">750 ml</SelectItem>
        </SelectContent>
      </Select>,
    );

    // then
    expect(heightOf(screen.getByRole("combobox", { name: "Size" }))).toBe(height);
  });
});
