import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageSpinner } from "@/ui/page-spinner";

describe("PageSpinner", () => {
  it("shows a spinner in the middle of the page", () => {
    // when
    render(<PageSpinner />);

    // then
    const spinner = screen.getByRole("status");
    const { top, left, width, height } = spinner.getBoundingClientRect();
    expect(Math.round(left + width / 2)).toBe(Math.round(window.innerWidth / 2));
    expect(Math.round(top + height / 2)).toBe(Math.round(window.innerHeight / 2));
  });
});
