import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf } from "./control-height";
import { Field, FieldLabel } from "@/ui/field";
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
