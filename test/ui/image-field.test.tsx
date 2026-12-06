import "@/ui/index.css";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ImageField } from "@/ui/image-field";

describe("ImageField", () => {
  it("names its group, and shows its frame, actions and hint, with a polite status", () => {
    // when
    render(
      <ImageField
        legend="Logo"
        frame={<span>frame</span>}
        actions={<button>Change</button>}
        hint="PNG, up to 2 MB."
        status="Saved"
      />,
    );

    // then
    const group = screen.getByRole("group", { name: "Logo" });
    expect(within(group).getByText("frame")).toBeDefined();
    expect(within(group).getByRole("button", { name: "Change" })).toBeDefined();
    expect(within(group).getByText("PNG, up to 2 MB.")).toBeDefined();
    expect(within(group).getByRole("status").textContent).toBe("Saved");
  });

  it("shows its error and its footer in place of the hint", () => {
    // when
    render(
      <ImageField
        legend="Logo"
        frame={<span>frame</span>}
        actions={<button>Change</button>}
        hint="PNG, up to 2 MB."
        error="Couldn't upload the logo."
        footer={<span>Reference: 4bf92f35</span>}
      />,
    );

    // then
    expect(screen.getByRole("alert").textContent).toBe("Couldn't upload the logo.");
    expect(screen.getByText("Reference: 4bf92f35")).toBeDefined();
    expect(screen.queryByText("PNG, up to 2 MB.")).toBeNull();
  });

  it("shows only its frame and what's under it when there are no actions", () => {
    // when
    render(
      <ImageField legend="Logo" frame={<span>frame</span>} hint="PNG, up to 2 MB.">
        <p>below</p>
      </ImageField>,
    );

    // then
    expect(screen.getByText("frame")).toBeDefined();
    expect(screen.getByText("below")).toBeDefined();
    expect(screen.queryByText("PNG, up to 2 MB.")).toBeNull();
  });
});
