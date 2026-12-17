import { breakpoint } from "@cantilevr/lume-tokens";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { eitherSideOf } from "./breakpoints";
import { widthOf } from "./control-height";
import { Input } from "@/ui/input";
import { RepeatedRow, RepeatedRowField, RepeatedRows } from "@/ui/repeated-rows";

type Props = {
  rows?: string[];
  onAdd?: () => void;
  onRemove?: (row: string) => void;
  isAddDisabled?: boolean;
  addHint?: string;
};

function Formats({ rows = ["750 ml"], onAdd = () => {}, onRemove = () => {}, ...add }: Props) {
  return (
    <RepeatedRows addLabel="Add a format" onAdd={onAdd} {...add}>
      {rows.map((row) => (
        <RepeatedRow key={row} removeLabel={`Remove ${row}`} onRemove={() => onRemove(row)}>
          <RepeatedRowField width="wide">
            <Input aria-label={`Size of ${row}`} defaultValue={row} />
          </RepeatedRowField>
        </RepeatedRow>
      ))}
    </RepeatedRows>
  );
}

describe("RepeatedRows", () => {
  it("shows each row's fields, with its own Remove", async () => {
    // given
    const onRemove = vi.fn();
    render(<Formats rows={["750 ml", "Magnum"]} onRemove={onRemove} />);

    // when
    await userEvent.click(screen.getByRole("button", { name: "Remove Magnum" }));

    // then
    expect(screen.getByRole("textbox", { name: "Size of 750 ml" })).toBeDefined();
    expect(onRemove).toHaveBeenCalledWith("Magnum");
  });

  it("adds a row with Add", async () => {
    // given
    const onAdd = vi.fn();
    render(<Formats onAdd={onAdd} />);

    // when
    await userEvent.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("disables Add with its hint beside it", () => {
    // given, when
    render(<Formats isAddDisabled addHint="Up to 20 formats." />);

    // then
    const add = screen.getByRole("button", { name: "Add a format" }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    const hint = document.getElementById(add.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Up to 20 formats.");
  });
});

describe("RepeatedRowField", () => {
  it.each(eitherSideOf(breakpoint.sm))(
    "at $width px, sets a medium field to its own width: $isPast",
    async ({ width, isPast }) => {
      // given
      await page.viewport(width, 800);

      // when
      render(
        <RepeatedRows addLabel="Add a format" onAdd={() => {}}>
          <RepeatedRow removeLabel="Remove" onRemove={() => {}}>
            <RepeatedRowField width="medium">
              <p>Size</p>
            </RepeatedRowField>
          </RepeatedRow>
        </RepeatedRows>,
      );

      // then
      const field = screen.getByText("Size").parentElement as HTMLElement;
      const row = field.parentElement as HTMLElement;
      expect(widthOf(field) < widthOf(row)).toBe(isPast);
    },
  );
});
