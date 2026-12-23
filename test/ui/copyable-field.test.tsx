import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { CopyableField } from "@/ui/copyable-field";

const VALUE = "https://api.lumeserve.com/mcp";

function renderField() {
  return render(
    <CopyableField label="Address" value={VALUE} copyLabel="Copy" copiedLabel="Copied" />,
  );
}

describe("CopyableField", () => {
  it("shows its value, read-only, named by its label", () => {
    // when
    renderField();

    // then
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Address" });
    expect(field.value).toBe(VALUE);
    expect(field.readOnly).toBe(true);
  });

  it("copies its value, and says so", async () => {
    // given
    const user = userEvent.setup();
    renderField();

    // when
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // then
    expect(await navigator.clipboard.readText()).toBe(VALUE);
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });
});

describe.each(pointers)("CopyableField with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    const { container } = renderField();

    // then
    const box = container.querySelector<HTMLElement>("[data-slot=input-group]");
    if (!box) throw new Error("CopyableField draws an input group");
    expect(heightOf(box)).toBe(height);
  });
});
