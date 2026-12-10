import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { TagInput } from "@/ui/tag-input";

type Props = {
  tags?: string[];
  onAdd?: (texts: string[], rest: string) => void;
  onRemove?: (index: number) => void;
  invalidIndex?: number;
  isReadOnly?: boolean;
  isFull?: boolean;
};

function Grapes({
  tags = [],
  onAdd = () => {},
  onRemove = () => {},
  invalidIndex,
  isReadOnly,
  isFull,
}: Props) {
  const [value, setValue] = useState("");
  return (
    <TagInput
      aria-label="Grapes"
      tags={tags}
      value={value}
      onValueChange={setValue}
      onAdd={(texts, rest) => {
        onAdd(texts, rest);
        setValue(rest);
      }}
      onRemove={onRemove}
      removeLabel={(tag) => `Remove ${tag}`}
      invalidIndex={invalidIndex}
      isReadOnly={isReadOnly}
      isFull={isFull}
    />
  );
}

describe("TagInput", () => {
  it("shows its tags as chips, each with a button that removes it", async () => {
    // given
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Grapes tags={["Baga", "Touriga Nacional"]} onRemove={onRemove} />);

    // when
    await user.click(screen.getByRole("button", { name: "Remove Touriga Nacional" }));

    // then
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(1);
    expect(document.activeElement).toBe(screen.getByLabelText("Grapes"));
  });

  it("gives what's typed on Enter", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes onAdd={onAdd} />);

    // when
    await user.type(screen.getByLabelText("Grapes"), "Baga{Enter}");

    // then
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Baga"], "");
  });

  it("gives what's before a comma, keeping what's after it", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes onAdd={onAdd} />);

    // when
    await user.click(screen.getByLabelText("Grapes"));
    await user.paste("Baga, Tinta Roriz, Rufe");

    // then
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Baga", " Tinta Roriz"], " Rufe");
    expect(screen.getByLabelText("Grapes")).toHaveProperty("value", " Rufe");
  });

  it("gives what's typed when it's left", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes onAdd={onAdd} />);

    // when
    await user.type(screen.getByLabelText("Grapes"), "Baga");
    await user.tab();

    // then
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Baga"], "");
  });

  it("removes the last tag on Backspace when nothing is typed", async () => {
    // given
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Grapes tags={["Baga", "Touriga Nacional"]} onRemove={onRemove} />);

    // when
    await user.type(screen.getByLabelText("Grapes"), "{Backspace}");

    // then
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("marks the invalid tag", () => {
    // when
    render(<Grapes tags={["Baga", "Touriga Nacional"]} invalidIndex={1} />);

    // then
    const variantOf = (tag: string) =>
      screen.getByRole("button", { name: `Remove ${tag}` }).parentElement?.dataset.variant;
    expect(variantOf("Baga")).toBe("secondary");
    expect(variantOf("Touriga Nacional")).toBe("destructive");
  });

  it("takes no text when full, but keeps focus and removes the last on Backspace", async () => {
    // given
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Grapes tags={["Baga"]} onRemove={onRemove} isFull />);

    // when
    await user.type(screen.getByLabelText("Grapes"), "Rufete{Backspace}");

    // then
    const input = screen.getByLabelText("Grapes");
    expect(input).toHaveProperty("value", "");
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(input);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("takes nothing while read-only", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(<Grapes tags={["Baga"]} onAdd={onAdd} onRemove={onRemove} isReadOnly />);

    // when
    await user.type(screen.getByLabelText("Grapes"), "Rufete{Enter}{Backspace}");

    // then
    expect(onAdd).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Remove Baga" })).toHaveProperty("disabled", true);
  });
});

describe.each(pointers)("TagInput with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<Grapes tags={["Baga"]} />);

    // then
    const box = screen.getByLabelText("Grapes").parentElement;
    expect(box && heightOf(box)).toBe(height);
  });
});
