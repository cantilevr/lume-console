import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FileRow } from "@/ui/file-row";

describe("FileRow", () => {
  it("shows its name as a link opening in a new tab, its detail and its actions", () => {
    // when
    render(
      <FileRow
        icon={<svg data-testid="icon" />}
        name="Technical sheet"
        href="http://files.lume.test/sheet.pdf"
        detail="PDF"
        actions={<button>Change</button>}
      />,
    );

    // then
    const link = screen.getByRole("link", { name: "Technical sheet" });
    expect(link.getAttribute("href")).toBe("http://files.lume.test/sheet.pdf");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noreferrer");
    expect(screen.getByText("PDF")).toBeDefined();
    expect(screen.getByRole("button", { name: "Change" })).toBeDefined();
  });

  it("shows its name as text without a link", () => {
    // when
    render(<FileRow icon={<svg />} name="Technical sheet" detail="Uploading" />);

    // then
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Technical sheet")).toBeDefined();
  });

  it("shows a spinner in place of its actions while busy", () => {
    // when
    const { container } = render(
      <FileRow
        icon={<svg />}
        name="Technical sheet"
        detail="Uploading"
        actions={<button>Change</button>}
        isBusy
      />,
    );

    // then
    expect(container.querySelector("[data-slot=spinner]")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("marks itself invalid with a destructive border", () => {
    // when
    const { container } = render(
      <FileRow icon={<svg />} name="Technical sheet" detail="PDF" isInvalid />,
    );

    // then
    const row = container.querySelector<HTMLElement>("[data-slot=file-row]");
    expect(row?.dataset.invalid).toBe("true");
    expect(getComputedStyle(row as HTMLElement).borderColor).not.toBe(
      getComputedStyle(document.body).borderColor,
    );
  });
});
