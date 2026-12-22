import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf } from "./control-height";
import { Field, FieldLabel, FieldLabelRow } from "@/ui/field";
import { Input } from "@/ui/input";

describe("FieldLabel", () => {
  it("names its input without showing when hidden", () => {
    // given, when
    render(
      <Field>
        <FieldLabel htmlFor="price" isHidden>
          Price
        </FieldLabel>
        <Input id="price" />
      </Field>,
    );

    // then
    expect(screen.getByRole("textbox", { name: "Price" })).toBeDefined();
    expect(heightOf(screen.getByText("Price"))).toBeLessThanOrEqual(1);
  });
});

describe("FieldLabelRow", () => {
  it("puts what's beside the label on the same line, at its end", () => {
    // given, when
    render(
      <Field>
        <FieldLabelRow>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <button type="button">EN</button>
        </FieldLabelRow>
        <Input id="name" />
      </Field>,
    );

    // then
    const label = screen.getByText("Name").getBoundingClientRect();
    const aside = screen.getByRole("button", { name: "EN" }).getBoundingClientRect();
    const input = screen.getByRole("textbox", { name: "Name" }).getBoundingClientRect();
    expect(aside.top).toBeLessThan(label.bottom);
    expect(aside.right).toBe(input.right);
  });
});
