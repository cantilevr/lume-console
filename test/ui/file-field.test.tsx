import "@/ui/index.css";
import { render, screen, within } from "@testing-library/react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import { FileField } from "@/ui/file-field";

function dropOn(target: Element, file: File) {
  const drop = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(drop, "dataTransfer", { value: { files: [file] } });
  target.dispatchEvent(drop);
  return drop;
}

describe("FileField", () => {
  it("names its group, and shows its file and hint, with a polite status", () => {
    // when
    render(
      <FileField legend="Technical sheet" file={<span>row</span>} hint="A PDF." status="Saved" />,
    );

    // then
    const group = screen.getByRole("group", { name: "Technical sheet" });
    expect(within(group).getByText("row")).toBeDefined();
    expect(within(group).getByText("A PDF.")).toBeDefined();
    expect(within(group).getByRole("status").textContent).toBe("Saved");
  });

  it("shows its error and its footer in place of the hint", () => {
    // when
    render(
      <FileField
        legend="Technical sheet"
        file={<span>row</span>}
        hint="A PDF."
        error="Use a PDF file."
        footer={<span>Reference: 4bf92f35</span>}
      />,
    );

    // then
    expect(screen.getByRole("alert").textContent).toBe("Use a PDF file.");
    expect(screen.getByText("Reference: 4bf92f35")).toBeDefined();
    expect(screen.queryByText("A PDF.")).toBeNull();
  });

  it("shows no hint when it has none, and what's under it", () => {
    // when
    render(
      <FileField legend="Technical sheet" file={<span>row</span>}>
        <p>below</p>
      </FileField>,
    );

    // then
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("below")).toBeDefined();
  });

  it("gives the first file dropped on it", () => {
    // given
    const onDropFile = vi.fn();
    render(<FileField legend="Technical sheet" file={<span>row</span>} onDropFile={onDropFile} />);
    const file = new File(["%PDF"], "sheet.pdf", { type: "application/pdf" });

    // when
    const drop = dropOn(screen.getByText("row"), file);

    // then
    expect(onDropFile).toHaveBeenCalledWith(file);
    expect(drop.defaultPrevented).toBe(true);
  });

  it("keeps a drop from the browser when it takes none", () => {
    // given
    render(<FileField legend="Technical sheet" file={<span>row</span>} />);

    // when
    const drop = dropOn(screen.getByText("row"), new File(["x"], "sheet.pdf"));

    // then
    expect(drop.defaultPrevented).toBe(true);
  });

  it("takes no file dropped on a dialog it holds, which shows outside it", () => {
    // given
    const onDropFile = vi.fn();
    render(
      <FileField legend="Technical sheet" file={<span>row</span>} onDropFile={onDropFile}>
        {createPortal(<p>dialog</p>, document.body)}
      </FileField>,
    );

    // when
    const drop = dropOn(screen.getByText("dialog"), new File(["%PDF"], "sheet.pdf"));

    // then
    expect(onDropFile).not.toHaveBeenCalled();
    expect(drop.defaultPrevented).toBe(true);
  });
});
