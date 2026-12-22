import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldFrame } from "@/platform/forms/field-frame";

describe("FieldFrame", () => {
  it("puts what's aside on the label's line", () => {
    // when
    render(
      <FieldFrame id="name" label="Name" aside={<button type="button">EN</button>}>
        <input id="name" />
      </FieldFrame>,
    );

    // then
    const aside = screen.getByRole("button", { name: "EN" });
    expect(aside.parentElement).toBe(screen.getByText("Name").parentElement);
    expect(aside.parentElement).not.toBe(screen.getByRole("textbox").parentElement);
  });
});
