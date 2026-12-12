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
};

function Producer({ suggestions = [], onPick = () => {}, onEnter, onLeave }: Props) {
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
  it("lists the suggestions under what's typed, the first highlighted", async () => {
    // given
    const user = userEvent.setup();
    render(<Producer suggestions={quintas} />);

    // when
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");

    // then
    const list = await screen.findByRole("listbox", { name: "Producer" });
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(quintas);
    expect(options[0].getAttribute("aria-selected")).toBe("true");
    const input = screen.getByRole("combobox", { name: "Producer" });
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-controls")).toBe(list.id);
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);
    expect(document.activeElement).toBe(input);
  });

  it("picks the highlighted suggestion with the arrows and Enter, and closes the list", async () => {
    // given
    const user = userEvent.setup();
    const onPick = vi.fn();
    const onEnter = vi.fn();
    render(<Producer suggestions={quintas} onPick={onPick} onEnter={onEnter} />);
    const input = screen.getByRole("combobox", { name: "Producer" });
    await user.type(input, "Quinta");
    await screen.findByRole("listbox");

    // when
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}{Enter}");

    // then
    expect(onPick).toHaveBeenCalledExactlyOnceWith("Quinta do Vallado");
    expect(onEnter).not.toHaveBeenCalled();
    await closed();
    expect((input as HTMLInputElement).value).toBe("Quinta do Vallado");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("picks a suggestion clicked, keeping the focus in the field", async () => {
    // given
    const user = userEvent.setup();
    const onPick = vi.fn();
    const onLeave = vi.fn();
    render(<Producer suggestions={quintas} onPick={onPick} onLeave={onLeave} />);
    const input = screen.getByRole("combobox", { name: "Producer" });
    await user.type(input, "Quinta");

    // when
    await user.click(await screen.findByRole("option", { name: "Quinta da Pellada" }));

    // then
    expect(onPick).toHaveBeenCalledExactlyOnceWith("Quinta da Pellada");
    expect(onLeave).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
  });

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

  it("closes the list on Escape, keeping what's typed", async () => {
    // given
    const user = userEvent.setup();
    render(<Producer suggestions={quintas} />);
    const input = screen.getByRole("combobox", { name: "Producer" });
    await user.type(input, "Quinta");
    await screen.findByRole("listbox");

    // when
    await user.keyboard("{Escape}");

    // then
    await closed();
    expect((input as HTMLInputElement).value).toBe("Quinta");
    expect(document.activeElement).toBe(input);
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
