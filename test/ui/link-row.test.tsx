import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
import { LinkRow } from "@/ui/link-row";

const HREF = "https://cellar.lumeserve.com/quinta-x";

const actions = { copy: "Copy", copied: "Copied", open: "Open" };

describe("LinkRow", () => {
  it("shows its name and its address without the scheme", () => {
    // when
    render(<LinkRow name="Cellar" href={HREF} />);

    // then
    expect(screen.getByText("Cellar")).toBeDefined();
    expect(screen.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
  });

  it("has no buttons without actions", () => {
    // when
    render(<LinkRow name="Cellar" href={HREF} />);

    // then
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("copies the whole address, and says so", async () => {
    // given
    const user = userEvent.setup();
    render(<LinkRow name="Cellar" href={HREF} actions={actions} />);

    // when
    await user.click(screen.getByRole("button", { name: "Copy" }));

    // then
    expect(await navigator.clipboard.readText()).toBe(HREF);
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });

  it("opens the address in a new tab", () => {
    // when
    render(<LinkRow name="Cellar" href={HREF} actions={actions} />);

    // then
    const open = screen.getByRole("link", { name: "Open" });
    expect(open.getAttribute("href")).toBe(HREF);
    expect(open.getAttribute("target")).toBe("_blank");
    expect(open.getAttribute("rel")).toBe("noreferrer");
  });

  it("announces its notice, with the notice's action under it", () => {
    // when
    render(
      <LinkRow
        name="Cellar"
        href={HREF}
        notice={{ message: "Add a contact.", action: <a href="/details">Add one</a> }}
      />,
    );

    // then
    expect(screen.getByRole("alert").textContent).toBe("Add a contact.Add one");
    expect(screen.getByRole("link", { name: "Add one" }).getAttribute("href")).toBe("/details");
  });

  it("announces a notice without an action", () => {
    // when
    render(<LinkRow name="Cellar" href={HREF} notice={{ message: "Add a contact." }} />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("Add a contact.");
  });
});

describe.each(pointers)("LinkRow's buttons with a $pointer", ({ pointer, height }) => {
  it(`are ${height}px tall`, () => {
    // given
    setPointer(pointer);

    // when
    render(
      <LinkRow
        name="Cellar"
        href={HREF}
        actions={actions}
        notice={{ message: "Add a contact.", action: <a href="/details">Add one</a> }}
      />,
    );

    // then
    expect(heightOf(screen.getByRole("button", { name: "Copy" }))).toBe(height);
    expect(heightOf(screen.getByRole("link", { name: "Open" }))).toBe(height);
    expect(heightOf(screen.getByRole("link", { name: "Add one" }))).toBe(height);
  });
});
