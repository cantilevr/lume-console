import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldActions } from "@/ui/field-actions";

describe("FieldActions", () => {
  it("shows its buttons, and its status in a polite region", () => {
    // when
    render(
      <FieldActions status="Saved">
        <button>Save</button>
      </FieldActions>,
    );

    // then
    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Saved");
  });

  it("keeps its status region, empty, when there's nothing to say", () => {
    // when
    render(
      <FieldActions>
        <button>Save</button>
      </FieldActions>,
    );

    // then
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
