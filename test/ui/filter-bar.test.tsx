import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { widthOf } from "./control-height";
import { Combobox } from "@/ui/combobox";
import { FilterBar, FilterBarSkeleton } from "@/ui/filter-bar";

describe("FilterBar", () => {
  it("gives each field in it the same narrow width", () => {
    // when
    render(
      <FilterBar>
        {["Producer", "Region"].map((label) => (
          <Combobox
            key={label}
            label={label}
            aria-label={label}
            value=""
            onValueChange={() => {}}
            suggestions={[]}
            onPick={() => {}}
          />
        ))}
      </FilterBar>,
    );

    // then
    const widths = screen.getAllByRole("combobox").map(widthOf);
    expect(widths).toEqual([176, 176]);
  });

  it("draws, while loading, a bar for the status and one for each field", () => {
    // when
    const { container } = render(<FilterBarSkeleton fields={3} />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });
});
