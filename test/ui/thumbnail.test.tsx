import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { Wine } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Thumbnail } from "@/ui/thumbnail";

const tall =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2250%22%20height%3D%22200%22%3E%3Crect%20width%3D%2250%22%20height%3D%22200%22%2F%3E%3C%2Fsvg%3E";

function thumbnail(container: HTMLElement) {
  const found = container.querySelector<HTMLElement>("[data-slot=thumbnail]");
  if (!found) throw new Error("no thumbnail");
  return found;
}

describe("Thumbnail", () => {
  it("shows its icon when there's no image", () => {
    // when
    render(<Thumbnail src={null} icon={<Wine data-testid="bottle" />} />);

    // then
    expect(screen.getByTestId("bottle")).toBeDefined();
  });

  it.each([
    ["lg", 40],
    ["xl", 64],
  ] as const)("fits the image whole in a square, %s: %ipx", async (size, px) => {
    // when
    const { container } = render(
      <Thumbnail src={tall} icon={<Wine data-testid="bottle" />} size={size} />,
    );

    // then
    const image = container.querySelector("img");
    await expect.poll(() => image?.naturalWidth).toBeGreaterThan(0);
    const box = thumbnail(container).getBoundingClientRect();
    expect([box.width, box.height]).toEqual([px, px]);
    expect(image && getComputedStyle(image).objectFit).toBe("contain");
    expect(image?.getAttribute("alt")).toBe("");
    expect(screen.queryByTestId("bottle")).toBeNull();
  });

  it("is 40px square by default", () => {
    // when
    const { container } = render(<Thumbnail src={null} icon={<Wine />} />);

    // then
    const box = thumbnail(container).getBoundingClientRect();
    expect([box.width, box.height]).toEqual([40, 40]);
  });

  it("shows its icon when the image doesn't load", async () => {
    // when
    render(<Thumbnail src="/no-such-photo.png" icon={<Wine data-testid="bottle" />} />);

    // then
    await expect.poll(() => screen.queryByTestId("bottle")).not.toBeNull();
  });
});
