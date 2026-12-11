import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aWine } from "../../../builders/wine";
import { MissingAlert } from "@/features/cellar/components/missing-alert";

describe("MissingAlert", () => {
  it("names what a draft is missing, in the API's order", () => {
    // when
    render(<MissingAlert wine={aWine({ missing: ["producer", "alcohol", "offers"] })} />);

    // then
    expect(screen.getByText("Not published yet")).toBeDefined();
    expect(
      screen.getByText("To publish, add the producer, the alcohol and a format."),
    ).toBeDefined();
  });

  it("shows nothing for a draft missing nothing", () => {
    // when
    const { container } = render(<MissingAlert wine={aWine({ missing: [] })} />);

    // then
    expect(container.textContent).toBe("");
  });
});
