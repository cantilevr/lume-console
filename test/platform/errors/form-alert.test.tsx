import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormAlert } from "@/platform/errors/form-alert";

describe("FormAlert", () => {
  it("shows nothing when nothing failed", () => {
    // when
    render(<FormAlert failure={null} />);

    // then
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the failure's sentence", () => {
    // when
    render(<FormAlert failure={{ text: "Check the fields marked.", reference: null }} />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("Check the fields marked.");
  });

  it("shows the reference under the sentence when there's one", () => {
    // when
    render(<FormAlert failure={{ text: "Couldn't save.", reference: "4bf92f3577b34da6" }} />);

    // then
    expect(screen.getByRole("alert").textContent).toContain("Reference: 4bf92f35");
  });
});
