import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileButton } from "@/ui/file-button";

function fileInput(container: HTMLElement) {
  const input = container.querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("no file input");
  return input;
}

describe("FileButton", () => {
  it("is a button that opens a file picker of the types it accepts", async () => {
    // given
    const user = userEvent.setup();
    const { container } = render(
      <FileButton accept="image/png,image/webp" onPick={vi.fn()}>
        Upload a logo
      </FileButton>,
    );
    const opened = vi.fn();
    fileInput(container).addEventListener("click", (event) => {
      event.preventDefault();
      opened();
    });

    // when
    await user.click(screen.getByRole("button", { name: "Upload a logo" }));

    // then
    expect(opened).toHaveBeenCalledOnce();
    expect(fileInput(container).accept).toBe("image/png,image/webp");
    expect(fileInput(container).hidden).toBe(true);
  });

  it("gives the file picked, and lets the same file be picked again", async () => {
    // given
    const onPick = vi.fn();
    const user = userEvent.setup();
    const file = new File(["a"], "logo.png", { type: "image/png" });
    const { container } = render(
      <FileButton accept="image/png" onPick={onPick}>
        Upload a logo
      </FileButton>,
    );

    // when
    await user.upload(fileInput(container), file);
    await user.upload(fileInput(container), file);

    // then
    expect(onPick).toHaveBeenCalledTimes(2);
    expect(onPick).toHaveBeenCalledWith(file);
  });

  it("waits while pending", () => {
    // when
    render(
      <FileButton accept="image/png" onPick={vi.fn()} isPending>
        Upload a logo
      </FileButton>,
    );

    // then
    expect(screen.getByRole("button", { name: "Upload a logo" }).hasAttribute("disabled")).toBe(
      true,
    );
  });
});
