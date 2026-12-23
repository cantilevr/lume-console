import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { ToggleGroup, ToggleGroupItem, ToggleGroupSkeleton } from "@/ui/toggle-group";

type StatusProps = {
  value: string;
  onValueChange?: (value: string) => void;
};

function Status({ value, onValueChange = () => {} }: StatusProps) {
  return (
    <ToggleGroup label="Status" variant="outline" value={value} onValueChange={onValueChange}>
      <ToggleGroupItem value="all">All</ToggleGroupItem>
      <ToggleGroupItem value="drafts">Drafts</ToggleGroupItem>
      <ToggleGroupItem value="published">Published</ToggleGroupItem>
    </ToggleGroup>
  );
}

function ChosenStatus() {
  const [value, setValue] = useState("all");

  return <Status value={value} onValueChange={setValue} />;
}

function checked() {
  return screen
    .getAllByRole("radio")
    .filter((choice) => choice.getAttribute("aria-checked") === "true")
    .map((choice) => choice.textContent);
}

describe("ToggleGroup", () => {
  it("is a group named by its label, its value the one choice marked", () => {
    // when
    render(<Status value="drafts" />);

    // then
    expect(screen.getByRole("radiogroup", { name: "Status" })).toBeDefined();
    expect(checked()).toEqual(["Drafts"]);
  });

  it("reports the choice pressed", async () => {
    // given
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Status value="all" onValueChange={onValueChange} />);

    // when
    await user.click(screen.getByRole("radio", { name: "Published" }));

    // then
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("published");
  });

  it("keeps its choice marked when it's pressed again", async () => {
    // given
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Status value="drafts" onValueChange={onValueChange} />);

    // when
    await user.click(screen.getByRole("radio", { name: "Drafts" }));

    // then
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checked()).toEqual(["Drafts"]);
  });

  it("marks the choice its owner keeps", async () => {
    // given
    const user = userEvent.setup();
    render(<ChosenStatus />);

    // when
    await user.click(screen.getByRole("radio", { name: "Drafts" }));

    // then
    expect(checked()).toEqual(["Drafts"]);
  });
});

describe.each(pointers)("ToggleGroupItem with a $pointer", ({ pointer, height }) => {
  it.each(["default", "sm", "lg"] as const)(`is ${height}px tall at size %s`, (size) => {
    // given
    setPointer(pointer);

    // when
    render(
      <ToggleGroup label="Status" size={size} value="all" onValueChange={() => {}}>
        <ToggleGroupItem value="all">All</ToggleGroupItem>
      </ToggleGroup>,
    );

    // then
    expect(heightOf(screen.getByRole("radio", { name: "All" }))).toBe(height);
  });
});

describe.each(pointers)("ToggleGroupSkeleton with a $pointer", ({ pointer, height }) => {
  it(`stands in a group ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    const { container } = render(<ToggleGroupSkeleton />);

    // then
    const skeleton = container.querySelector("[data-slot=skeleton]");
    expect(skeleton && heightOf(skeleton)).toBe(height);
  });
});
