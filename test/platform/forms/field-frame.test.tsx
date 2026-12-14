import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldFrame } from "@/platform/forms/field-frame";

function renderFrame(isLabelHidden: boolean) {
  render(
    <FieldFrame
      id="label"
      label="Label"
      isLabelHidden={isLabelHidden}
      aside={<button type="button">EN</button>}
    >
      <input id="label" />
    </FieldFrame>,
  );
}

describe("FieldFrame", () => {
  it("puts what's aside on the label's line", () => {
    // when
    renderFrame(false);

    // then
    const aside = screen.getByRole("button", { name: "EN" });
    expect(aside.parentElement).toBe(screen.getByText("Label").parentElement);
    expect(aside.parentElement).not.toBe(screen.getByRole("textbox").parentElement);
  });

  it("puts what's aside after the control when the label is hidden", () => {
    // when
    renderFrame(true);

    // then
    const aside = screen.getByRole("button", { name: "EN" });
    expect(aside.previousElementSibling).toBe(screen.getByRole("textbox", { name: "Label" }));
  });
});
