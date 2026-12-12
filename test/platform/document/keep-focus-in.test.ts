import { describe, expect, it } from "vitest";
import { keepFocusIn } from "@/platform/document/keep-focus-in";

function aField() {
  const field = document.createElement("fieldset");
  field.tabIndex = -1;
  const button = document.createElement("button");
  field.append(button);
  document.body.append(field);
  return { field, button };
}

describe("keepFocusIn", () => {
  it("moves focus to the element when it's inside it", () => {
    // given
    const { field, button } = aField();
    button.focus();

    // when
    keepFocusIn(field);

    // then
    expect(document.activeElement).toBe(field);
  });

  it("leaves focus where it is when it's elsewhere", () => {
    // given
    const { field } = aField();
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    elsewhere.focus();

    // when
    keepFocusIn(field);

    // then
    expect(document.activeElement).toBe(elsewhere);
  });
});
