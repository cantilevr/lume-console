import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LogoAvatar } from "@/ui/logo-avatar";

const logo =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%2F%3E%3C%2Fsvg%3E";

describe("LogoAvatar", () => {
  it("shows the initials of its name when there's no logo", () => {
    // when
    render(<LogoAvatar src={null} name="Casa Ferreira" />);

    // then
    expect(screen.getByText("CF")).toBeDefined();
  });

  it("shows the logo, 40px square, when there's one", async () => {
    // when
    const { container } = render(<LogoAvatar src={logo} name="Casa Ferreira" />);

    // then
    await expect.poll(() => container.querySelector("img")).not.toBeNull();
    const box = container.querySelector("[data-slot=avatar]")?.getBoundingClientRect();
    expect([box?.width, box?.height]).toEqual([40, 40]);
  });

  it.each([
    ["sm", 24],
    ["md", 32],
    ["xl", 64],
  ] as const)("is %s: %ipx square", async (size, px) => {
    // when
    const { container } = render(<LogoAvatar src={logo} name="Casa Ferreira" size={size} />);

    // then
    await expect.poll(() => container.querySelector("img")).not.toBeNull();
    const box = container.querySelector("[data-slot=avatar]")?.getBoundingClientRect();
    expect([box?.width, box?.height]).toEqual([px, px]);
  });

  it("keeps its fallback from screen readers, as the name beside it says it", () => {
    // when
    render(<LogoAvatar src={null} name="Casa Ferreira" />);

    // then
    expect(screen.getByText("CF").getAttribute("aria-hidden")).toBe("true");
  });
});
