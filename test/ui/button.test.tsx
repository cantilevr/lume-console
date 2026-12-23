import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer, widthOf } from "./control-height";
import { Button } from "@/ui/button";

const sizes = ["default", "xs", "sm", "lg"] as const;

const iconSizes = ["icon", "icon-xs", "icon-sm", "icon-lg"] as const;

describe.each(pointers)("Button with a $pointer", ({ pointer, height }) => {
  it.each(sizes)(`is ${height}px tall at size %s`, (size) => {
    // given
    setPointer(pointer);

    // when
    render(<Button size={size}>Save</Button>);

    // then
    expect(heightOf(screen.getByRole("button"))).toBe(height);
  });

  it.each(iconSizes)(`is ${height}px square at size %s`, (size) => {
    // given
    setPointer(pointer);

    // when
    render(<Button size={size} aria-label="Close" />);

    // then
    const button = screen.getByRole("button");
    expect([heightOf(button), widthOf(button)]).toEqual([height, height]);
  });
});

describe("Button while pending", () => {
  it("is disabled at once, with no spinner", () => {
    // when
    render(<Button isPending>Save</Button>);

    // then
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveProperty("disabled", true);
    expect(button.querySelector("[data-slot=spinner]")).toBeNull();
  });

  it("shows a spinner when asked", () => {
    // when
    render(
      <Button isPending showsSpinner>
        Save
      </Button>,
    );

    // then
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector("[data-slot=spinner]")).not.toBeNull();
  });
});

describe("Button as its child", () => {
  it("draws its child in its place", () => {
    // when
    render(
      <Button asChild>
        <a href="/accounts">Your accounts</a>
      </Button>,
    );

    // then
    expect(screen.getByRole("link", { name: "Your accounts" }).dataset.slot).toBe("button");
  });
});
