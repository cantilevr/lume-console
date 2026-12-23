import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Suggestions } from "@/ui/suggestions";

type Props = {
  suggestions?: string[];
  onPick?: (suggestion: string) => void;
  onEnter?: () => void;
  onLeave?: () => void;
  isReadOnly?: boolean;
};

function Producer({ suggestions = [], onPick = () => {}, onEnter, onLeave, isReadOnly }: Props) {
  const [value, setValue] = useState("");

  return (
    <>
      <Suggestions
        label="Producer"
        suggestions={value === "" ? [] : suggestions}
        onPick={(suggestion) => {
          onPick(suggestion);
          setValue(suggestion);
        }}
        isReadOnly={isReadOnly}
      >
        {(control) => (
          <input
            {...control.input}
            aria-label="Producer"
            value={value}
            onChange={(event) => {
              control.onType();
              setValue(event.target.value);
            }}
            onKeyDown={(event) => {
              if (!control.onKey(event) && event.key === "Enter") onEnter?.();
            }}
            onBlur={() => {
              control.onLeave();
              onLeave?.();
            }}
          />
        )}
      </Suggestions>
      <button type="button">Elsewhere</button>
    </>
  );
}

async function closed() {
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

const quintas = ["Quinta do Crasto", "Quinta do Vallado", "Quinta da Pellada"];

describe("Suggestions", () => {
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

  it("closes the list on leaving", async () => {
    // given
    const user = userEvent.setup();
    render(<Producer suggestions={quintas} />);
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");
    await screen.findByRole("listbox");

    // when
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    // then
    await closed();
  });

  it("opens no list, and picks nothing, while read-only", async () => {
    // given
    const user = userEvent.setup();
    const onPick = vi.fn();
    const onEnter = vi.fn();
    render(<Producer suggestions={quintas} onPick={onPick} onEnter={onEnter} isReadOnly />);
    const input = screen.getByRole("combobox", { name: "Producer" });

    // when
    await user.type(input, "Quinta{Enter}");

    // then
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(onPick).not.toHaveBeenCalled();
    expect(onEnter).toHaveBeenCalledOnce();
  });

  it("keeps its list closed once it's no longer read-only, until typed in again", async () => {
    // given
    const user = userEvent.setup();
    const { rerender } = render(<Producer suggestions={quintas} />);
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "Quinta");
    await screen.findByRole("listbox");
    rerender(<Producer suggestions={quintas} isReadOnly />);
    await closed();

    // when
    rerender(<Producer suggestions={quintas} />);

    // then
    expect(screen.queryByRole("listbox")).toBeNull();
    await user.type(screen.getByRole("combobox", { name: "Producer" }), " do");
    expect(await screen.findByRole("listbox")).toBeDefined();
  });
});
