import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { Combobox } from "@/ui/combobox";

type Props = {
  suggestions?: string[];
  onPick?: (suggestion: string) => void;
  onEnter?: () => void;
  onLeave?: () => void;
  readOnly?: boolean;
};

function Producer({ suggestions = [], onPick = () => {}, onEnter, onLeave, readOnly }: Props) {
  const [value, setValue] = useState("");

  return (
    <>
      <Combobox
        label="Producer"
        aria-label="Producer"
        value={value}
        onValueChange={setValue}
        suggestions={value === "" ? [] : suggestions}
        onPick={(suggestion) => {
          onPick(suggestion);
          setValue(suggestion);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") onEnter?.();
        }}
        onBlur={onLeave}
        readOnly={readOnly}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

async function settled() {
  await Promise.all(document.getAnimations().map((animation) => animation.finished));
}

async function closed() {
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

const quintas = ["Quinta do Crasto", "Quinta do Vallado", "Quinta da Pellada"];

describe("Combobox", () => {
  it("takes text that isn't suggested, giving Enter to its owner while no list shows", async () => {
    // given
    const user = userEvent.setup();
    const onEnter = vi.fn();
    render(<Producer onEnter={onEnter} />);
    const input = screen.getByRole("combobox", { name: "Producer" });

    // when
    await user.type(input, "Adega Mãe{Enter}");

    // then
    expect((input as HTMLInputElement).value).toBe("Adega Mãe");
    expect(onEnter).toHaveBeenCalledOnce();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-controls")).toBeNull();
  });

  it("closes the list on leaving, and tells its owner", async () => {
    // given
    const user = userEvent.setup();
    const onLeave = vi.fn();
    render(<Producer suggestions={quintas} onLeave={onLeave} />);
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");
    await screen.findByRole("listbox");

    // when
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    // then
    await closed();
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("closes its list, and picks nothing on Enter, once it turns read-only", async () => {
    // given
    const user = userEvent.setup();
    const onPick = vi.fn();
    const { rerender } = render(<Producer suggestions={quintas} onPick={onPick} />);
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");
    await screen.findByRole("listbox");

    // when
    rerender(<Producer suggestions={quintas} onPick={onPick} readOnly />);
    await user.keyboard("{Enter}");

    // then
    await closed();
    expect(onPick).not.toHaveBeenCalled();
  });
});

describe.each(pointers)("Combobox with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall, and so is each suggestion`, async () => {
    // given
    setPointer(pointer);
    const user = userEvent.setup();
    render(<Producer suggestions={quintas} />);

    // when
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");

    // then
    expect(heightOf(screen.getByRole("combobox", { name: "Producer" }))).toBe(height);
    const [first] = await screen.findAllByRole("option");
    await settled();
    expect(heightOf(first)).toBe(height);
  });
});
