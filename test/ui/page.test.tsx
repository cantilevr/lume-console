import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Page } from "@/ui/page";

describe("Page", () => {
  it("holds its sections, at most 768px wide", async () => {
    // when
    const { container } = render(
      <Page>
        <p>A section</p>
      </Page>,
    );

    // then
    expect(screen.getByText("A section")).toBeDefined();
    const page = container.firstElementChild as HTMLElement;
    expect(page.getBoundingClientRect().width).toBeLessThanOrEqual(768);
  });
});
