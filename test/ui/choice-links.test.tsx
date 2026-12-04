import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { ChoiceLinks } from "@/ui/choice-links";

const choices = [
  { value: "pt", label: "Português", lang: "pt-PT" },
  { value: "en", label: "English", lang: "en-GB" },
];

describe("ChoiceLinks", () => {
  it("shows the current choice as text, and the others as buttons", () => {
    // when
    render(<ChoiceLinks label="Language" choices={choices} current="en" onChoose={vi.fn()} />);

    // then
    const group = screen.getByRole("group", { name: "Language" });
    expect(group.querySelector("[aria-current=true]")?.textContent).toBe("English");
    expect(screen.queryByRole("button", { name: "English" })).toBeNull();
    expect(screen.getByRole("button", { name: "Português" }).getAttribute("lang")).toBe("pt-PT");
  });

  it("tells which one you chose", async () => {
    // given
    const onChoose = vi.fn();
    render(<ChoiceLinks label="Language" choices={choices} current="en" onChoose={onChoose} />);

    // when
    await userEvent.click(screen.getByRole("button", { name: "Português" }));

    // then
    expect(onChoose).toHaveBeenCalledWith("pt");
  });

  it.each(pointers)("is $height px tall with a $pointer", ({ pointer, height }) => {
    // given
    setPointer(pointer);

    // when
    render(<ChoiceLinks label="Language" choices={choices} current="en" onChoose={vi.fn()} />);

    // then
    expect(heightOf(screen.getByRole("button", { name: "Português" }))).toBe(height);
  });
});
