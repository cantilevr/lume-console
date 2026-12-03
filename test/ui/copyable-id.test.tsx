import "@/ui/index.css";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { CopyableId } from "@/ui/copyable-id";

const value = "4bf92f3577b34da6a3ce929d0e0e4736";

function renderId() {
  render(<CopyableId label="Reference" value={value} copyLabel="Copy" copiedLabel="Copied" />);
}

describe("CopyableId", () => {
  it("shows its label and the first 8 characters", () => {
    // when
    renderId();

    // then
    expect(screen.getByText(/Reference/).textContent).toBe("Reference: 4bf92f35");
  });

  it("copies the whole value, and says so", async () => {
    // given
    const user = userEvent.setup();
    renderId();

    // when
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // then
    expect(await navigator.clipboard.readText()).toBe(value);
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });
});

describe("CopyableId's Copied", () => {
  async function click(name: string) {
    await act(async () => fireEvent.click(screen.getByRole("button", { name })));
  }

  async function wait(ms: number) {
    await act(() => vi.advanceTimersByTimeAsync(ms));
  }

  it("lasts 2 seconds from the last click", async () => {
    // given
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    renderId();
    await click("Copy");
    await wait(1500);

    // when
    await click("Copied");
    await wait(1500);

    // then
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
    await wait(500);
    expect(screen.getByRole("button", { name: "Copy" })).toBeDefined();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
});

describe.each(pointers)("CopyableId's button with a $pointer", ({ pointer, height }) => {
  it(`is ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    renderId();

    // then
    expect(heightOf(screen.getByRole("button"))).toBe(height);
  });
});
