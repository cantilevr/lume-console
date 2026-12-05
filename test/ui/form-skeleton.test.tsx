import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormSkeleton } from "@/ui/form-skeleton";

describe("FormSkeleton", () => {
  it("has a label and an input for each field", () => {
    // when
    const { container } = render(<FormSkeleton fields={2} />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });

  it("has a place for an image and its button when it has one", () => {
    // when
    const { container } = render(<FormSkeleton fields={2} hasImage />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(6);
  });
});
