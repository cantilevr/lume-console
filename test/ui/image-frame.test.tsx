import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ImageFrame } from "@/ui/image-frame";

const wide =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22200%22%20height%3D%2250%22%3E%3Crect%20width%3D%22200%22%20height%3D%2250%22%2F%3E%3C%2Fsvg%3E";

function frame(container: HTMLElement) {
  const found = container.querySelector<HTMLElement>("[data-slot=image-frame]");
  if (!found) throw new Error("no frame");
  return found;
}

function drop(target: HTMLElement, files: File[]) {
  const dataTransfer = new DataTransfer();
  files.forEach((file) => dataTransfer.items.add(file));
  const event = new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer });
  return target.dispatchEvent(event);
}

describe("ImageFrame", () => {
  it("shows the initials of its name, hidden from screen readers, when there's no image", () => {
    // when
    render(<ImageFrame src={null} name="Casa Ferreira" />);

    // then
    expect(screen.getByText("CF").getAttribute("aria-hidden")).toBe("true");
  });

  it("shows its icon in place of the initials, hidden from screen readers, when there's no image", () => {
    // when
    const { container } = render(<ImageFrame src={null} icon={<svg data-testid="icon" />} />);

    // then
    expect(screen.getByTestId("icon").parentElement?.getAttribute("aria-hidden")).toBe("true");
    expect(frame(container).textContent).toBe("");
  });

  it("fits the image whole inside an 80px square", async () => {
    // when
    const { container } = render(<ImageFrame src={wide} name="Casa Ferreira" />);

    // then
    const image = container.querySelector("img");
    await expect.poll(() => image?.complete).toBe(true);
    const box = frame(container).getBoundingClientRect();
    expect([box.width, box.height]).toEqual([80, 80]);
    expect(image && getComputedStyle(image).objectFit).toBe("contain");
  });

  it("dims the image under a spinner while it's busy", () => {
    // when
    const { container } = render(<ImageFrame src={wide} name="Casa Ferreira" isBusy />);

    // then
    const image = container.querySelector("img");
    expect(image && getComputedStyle(image).opacity).toBe("0.4");
    expect(container.querySelector("[data-slot=spinner]")).not.toBeNull();
  });

  it("marks itself invalid", () => {
    // when
    const { container } = render(<ImageFrame src={null} name="Casa Ferreira" isInvalid />);

    // then
    expect(frame(container).getAttribute("data-invalid")).toBe("true");
    expect(getComputedStyle(frame(container)).borderColor).not.toBe(
      getComputedStyle(document.body).borderColor,
    );
  });

  it("takes the first of the files dropped on it", () => {
    // given
    const onDropFile = vi.fn();
    const first = new File(["a"], "a.png", { type: "image/png" });
    const { container } = render(
      <ImageFrame src={null} name="Casa Ferreira" onDropFile={onDropFile} />,
    );

    // when
    drop(frame(container), [first, new File(["b"], "b.png")]);

    // then
    expect(onDropFile).toHaveBeenCalledExactlyOnceWith(first);
  });

  it("keeps a drop it doesn't take from the browser, which would open the file", () => {
    // given
    const { container } = render(<ImageFrame src={null} name="Casa Ferreira" />);

    // when
    const isNotCancelled = drop(frame(container), [new File(["a"], "a.png")]);

    // then
    expect(isNotCancelled).toBe(false);
  });
});
