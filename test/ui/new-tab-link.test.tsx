import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NewTabLink } from "@/ui/new-tab-link";

describe("NewTabLink", () => {
  it("opens its address in a new tab", () => {
    // when
    render(<NewTabLink href="https://lumeserve.com/en/privacy">Privacy policy</NewTabLink>);

    // then
    const link = screen.getByRole("link", { name: "Privacy policy" });
    expect(link.getAttribute("href")).toBe("https://lumeserve.com/en/privacy");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noreferrer");
  });
});
