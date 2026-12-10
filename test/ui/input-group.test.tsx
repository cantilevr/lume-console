import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/ui/input-group";

function Alcohol() {
  return (
    <InputGroup data-testid="group">
      <InputGroupInput aria-label="Alcohol" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>%</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}

describe("InputGroup", () => {
  it("shows its addon beside the input", () => {
    // when
    render(<Alcohol />);

    // then
    const input = screen.getByLabelText("Alcohol").getBoundingClientRect();
    const addon = screen.getByText("%").getBoundingClientRect();
    expect(addon.left).toBeGreaterThanOrEqual(input.right);
  });
});

describe.each(pointers)("InputGroup with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall, its input inside it`, () => {
    // given
    setPointer(pointer);

    // when
    render(<Alcohol />);

    // then
    expect(heightOf(screen.getByTestId("group"))).toBe(height);
    expect(heightOf(screen.getByLabelText("Alcohol"))).toBeLessThanOrEqual(height);
  });
});
