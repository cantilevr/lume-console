import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { RadioGroup, RadioOption } from "@/ui/radio-group";

type Props = {
  onValueChange?: (value: string) => void;
};

function MainLanguage({ onValueChange }: Props) {
  return (
    <RadioGroup aria-label="Main language" value="pt" onValueChange={onValueChange}>
      <RadioOption value="pt" label="Português" />
      <RadioOption value="en" label="English" />
    </RadioGroup>
  );
}

describe("RadioOption", () => {
  it("is a radio of its group, named by its label, the group's value checked", () => {
    // when
    render(<MainLanguage />);

    // then
    expect(screen.getByRole("radiogroup", { name: "Main language" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Português", checked: true })).toBeDefined();
    expect(screen.getByRole("radio", { name: "English", checked: false })).toBeDefined();
  });

  it("is chosen by clicking its label", async () => {
    // given
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<MainLanguage onValueChange={onValueChange} />);

    // when
    await user.click(screen.getByText("English"));

    // then
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("en");
  });
});

describe.each(pointers)("RadioOption with a $pointer", ({ pointer, height }) => {
  it(`is a row ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<MainLanguage />);

    // then
    screen.getAllByRole("group").forEach((row) => expect(heightOf(row)).toBe(height));
  });
});
