import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aWine } from "../../../builders/wine";
import { WineStatusBadge } from "@/features/cellar/components/wine-status-badge";

describe("WineStatusBadge", () => {
  it("marks a draft with an outline badge, and a published wine with a filled one", () => {
    // when
    render(
      <>
        <WineStatusBadge wine={aWine({ status: "DRAFT" })} />
        <WineStatusBadge wine={aWine({ status: "PUBLISHED" })} />
      </>,
    );

    // then
    expect(screen.getByText("Draft").dataset.variant).toBe("outline");
    expect(screen.getByText("Published").dataset.variant).toBe("default");
  });
});
