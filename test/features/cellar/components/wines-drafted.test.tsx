import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WinesDrafted } from "@/features/cellar/components/wines-drafted";

describe("WinesDrafted", () => {
  it("says how many published wines go back to drafts", () => {
    // when
    render(<WinesDrafted count={3} language="en" />);

    // then
    expect(
      screen.getByText("3 published wines are named only in English and go back to drafts."),
    ).toBeDefined();
  });

  it("says one wine in the singular", () => {
    // when
    render(<WinesDrafted count={1} language="pt" />);

    // then
    expect(
      screen.getByText("1 published wine is named only in Português and goes back to drafts."),
    ).toBeDefined();
  });

  it("says wines go back to drafts, without a number, when there's no count", () => {
    // when
    render(<WinesDrafted count={null} language="en" />);

    // then
    expect(
      screen.getByText("Published wines named only in English go back to drafts."),
    ).toBeDefined();
  });

  it("says nothing when no wine goes back to drafts", () => {
    // when
    const { container } = render(<WinesDrafted count={0} language="en" />);

    // then
    expect(container.textContent).toBe("");
  });
});
