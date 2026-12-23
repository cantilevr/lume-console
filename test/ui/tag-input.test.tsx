import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { TagInput } from "@/ui/tag-input";

type Props = {
  tags?: string[];
  suggestions?: string[];
  onAdd?: (texts: string[], rest: string) => void;
  onRemove?: (index: number) => void;
  invalidIndex?: number;
  isReadOnly?: boolean;
  isFull?: boolean;
};

function Grapes({
  tags = [],
  suggestions = [],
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
      label="Grapes"
      tags={tags}
      suggestions={value === "" ? [] : suggestions}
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

const tourigas = ["Touriga Nacional", "Touriga Franca"];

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

  it("lists the suggestions under its chips, and gives the one picked with Enter as a tag", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes tags={["Baga"]} suggestions={tourigas} onAdd={onAdd} />);
    const input = screen.getByRole("combobox", { name: "Grapes" });

    // when
    await user.type(input, "Tour");
    const options = await screen.findAllByRole("option");
    await user.keyboard("{ArrowDown}{Enter}");

    // then
    expect(options.map((option) => option.textContent)).toEqual(tourigas);
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Touriga Franca"], "");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(document.activeElement).toBe(input);
  });

  it("gives a suggestion clicked as a tag, keeping the focus in the input", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes suggestions={tourigas} onAdd={onAdd} />);
    const input = screen.getByRole("combobox", { name: "Grapes" });
    await user.type(input, "Tour");

    // when
    await user.click(await screen.findByRole("option", { name: "Touriga Franca" }));

    // then
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Touriga Franca"], "");
    expect(document.activeElement).toBe(input);
  });

  it("closes its list, and picks no suggestion on Enter, once it's full", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const { rerender } = render(<Grapes tags={["Baga"]} suggestions={tourigas} onAdd={onAdd} />);
    await user.type(screen.getByRole("combobox", { name: "Grapes" }), "Tour");
    await screen.findByRole("listbox");

    // when
    rerender(<Grapes tags={["Baga"]} suggestions={tourigas} onAdd={onAdd} isFull />);
    await user.keyboard("{Enter}");

    // then
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(onAdd).not.toHaveBeenCalledWith(["Touriga Nacional"], "");
  });

  it("gives what's typed on Enter once Escape closes the suggestions", async () => {
    // given
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Grapes suggestions={tourigas} onAdd={onAdd} />);
    await user.type(screen.getByRole("combobox", { name: "Grapes" }), "Tour");
    await screen.findByRole("listbox");

    // when
    await user.keyboard("{Escape}{Enter}");

    // then
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Tour"], "");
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
