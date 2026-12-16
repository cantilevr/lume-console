import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TextLink } from "@/ui/text-link";

describe("TextLink", () => {
  it("is its child's link, in the same tab", () => {
    // when
    render(
      <TextLink>
        <a href="/settings/shared-link">Set the shared link</a>
      </TextLink>,
    );

    // then
    const link = screen.getByRole("link", { name: "Set the shared link" });
    expect(link.getAttribute("href")).toBe("/settings/shared-link");
    expect(link.getAttribute("target")).toBeNull();
  });
});
