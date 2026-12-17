import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { CopyableLink } from "@/ui/copyable-link";

const href = "https://cellar.lumeserve.com/quinta-x";
const labels = { copy: "Copy", copied: "Copied", open: "Open" };

describe("CopyableLink", () => {
  it("shows its address without the scheme", () => {
    // when
    render(<CopyableLink href={href} {...labels} />);

    // then
    expect(screen.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
  });

  it("copies the whole address, and says so", async () => {
    // given
    const user = userEvent.setup();
    render(<CopyableLink href={href} {...labels} />);

    // when
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // then
    expect(await navigator.clipboard.readText()).toBe(href);
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });

  it("opens the address in a new tab", () => {
    // when
    render(<CopyableLink href={href} {...labels} />);

    // then
    const open = screen.getByRole("link", { name: "Open" });
    expect(open.getAttribute("href")).toBe(href);
    expect(open.getAttribute("target")).toBe("_blank");
    expect(open.getAttribute("rel")).toBe("noreferrer");
  });
});

describe.each(pointers)("CopyableLink's buttons with a $pointer", ({ pointer, height }) => {
  it(`are ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(<CopyableLink href={href} {...labels} />);

    // then
    expect(heightOf(screen.getByRole("button", { name: "Copy" }))).toBe(height);
    expect(heightOf(screen.getByRole("link", { name: "Open" }))).toBe(height);
  });
});
