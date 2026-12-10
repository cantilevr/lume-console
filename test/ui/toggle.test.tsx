import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { Toggle } from "@/ui/toggle";

describe.each(pointers)("Toggle with a $pointer", ({ pointer, height }) => {
  it.each(["default", "sm", "lg"] as const)(`is ${height}px tall at size %s`, (size) => {
    // given
    setPointer(pointer);

    // when
    render(<Toggle size={size}>Bold</Toggle>);

    // then
    expect(heightOf(screen.getByRole("button", { name: "Bold" }))).toBe(height);
  });
});
