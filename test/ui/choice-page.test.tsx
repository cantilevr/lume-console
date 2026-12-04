import "@/ui/index.css";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Choice, ChoiceList, ChoicePage, ChoicePageSkeleton } from "@/ui/choice-page";

describe("ChoicePage", () => {
  it("shows its title as the page's heading, the line under it, and its choices", () => {
    // when
    render(
      <ChoicePage title="Choose an account" description="You're in more than one account.">
        <ChoiceList>
          <Choice
            link={<a href="/accounts/1" />}
            media={<span>CF</span>}
            title="Casa Ferreira"
            tags={["Cellar", "Menu"]}
          />
          <Choice
            link={<a href="/accounts/2" />}
            media={<span aria-hidden>AP</span>}
            title="Adega do Porto"
            tags={[]}
          />
        </ChoiceList>
      </ChoicePage>,
    );

    // then
    expect(screen.getByRole("heading", { level: 1, name: "Choose an account" })).toBeDefined();
    expect(screen.getByText("You're in more than one account.")).toBeDefined();
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    const [casa, adega] = items as [HTMLElement, HTMLElement];
    const link = within(casa).getByRole("link");
    expect(link.getAttribute("href")).toBe("/accounts/1");
    expect(within(link).getByText("CF")).toBeDefined();
    expect(within(link).getByText("Casa Ferreira")).toBeDefined();
    expect(within(link).getByText("Cellar")).toBeDefined();
    expect(within(link).getByText("Menu")).toBeDefined();
    expect(within(adega).getByRole("link", { name: "Adega do Porto" })).toBeDefined();
  });

  it("stands in a heading and three choices while it loads", () => {
    // when
    const { container } = render(<ChoicePageSkeleton />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });
});
