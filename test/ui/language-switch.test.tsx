import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { type LanguageChoice, LanguageSwitch } from "@/ui/language-switch";

const choices: LanguageChoice[] = [
  { value: "pt", code: "PT", label: "Português, has text", mark: "text" },
  { value: "en", code: "EN", label: "English, has an error", mark: "error" },
];

function renderSwitch(onValueChange = vi.fn()) {
  render(
    <LanguageSwitch
      label="Language of Name"
      value="pt"
      onValueChange={onValueChange}
      choices={choices}
    />,
  );
  return onValueChange;
}

describe("LanguageSwitch", () => {
  it("is a group named by its label, each language showing its code and named by its label", () => {
    // when
    renderSwitch();

    // then
    expect(screen.getByRole("radiogroup", { name: "Language of Name" })).toBeDefined();
    const pt = screen.getByRole("radio", { name: "Português, has text" });
    expect(pt.textContent).toBe("PT");
    expect(pt.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "English, has an error" }).textContent).toBe("EN");
  });

  it("marks each language as it's told", () => {
    // when
    renderSwitch();

    // then
    expect(screen.getByRole("radio", { name: /^Português/ }).dataset.mark).toBe("text");
    expect(screen.getByRole("radio", { name: /^English/ }).dataset.mark).toBe("error");
  });

  it("reports the language pressed", async () => {
    // given
    const onValueChange = renderSwitch();

    // when
    await userEvent.click(screen.getByRole("radio", { name: /^English/ }));

    // then
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("en");
  });
});

describe.each(pointers)("LanguageSwitch with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    renderSwitch();

    // then
    expect(heightOf(screen.getByRole("radio", { name: /^Português/ }))).toBe(height);
  });
});
