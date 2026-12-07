import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DescriptionItem, DescriptionList, DescriptionListSkeleton } from "@/ui/description-list";

describe("DescriptionList", () => {
  it("pairs each term with its value", () => {
    // when
    render(
      <DescriptionList>
        <DescriptionItem term="WhatsApp">+351 912 345 678</DescriptionItem>
        <DescriptionItem term="Products">Cellar</DescriptionItem>
      </DescriptionList>,
    );

    // then
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
      "WhatsApp",
      "Products",
    ]);
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
      "+351 912 345 678",
      "Cellar",
    ]);
  });

  it("shows a placeholder value muted, as its term", () => {
    // when
    render(
      <DescriptionList>
        <DescriptionItem term="WhatsApp">+351 912 345 678</DescriptionItem>
        <DescriptionItem term="Products" isPlaceholder>
          No products on yet
        </DescriptionItem>
      </DescriptionList>,
    );

    // then
    const [set, placeholder] = screen.getAllByRole("definition") as [HTMLElement, HTMLElement];
    const term = screen.getByText("Products");
    expect(getComputedStyle(placeholder).color).toBe(getComputedStyle(term).color);
    expect(getComputedStyle(set).color).not.toBe(getComputedStyle(term).color);
  });

  it("draws a line above itself only when asked", () => {
    // when
    render(
      <>
        <DescriptionList>
          <DescriptionItem term="Name">Casa Ferreira</DescriptionItem>
        </DescriptionList>
        <DescriptionList hasDivider>
          <DescriptionItem term="WhatsApp">+351 912 345 678</DescriptionItem>
        </DescriptionList>
      </>,
    );

    // then
    const [plain, divided] = [...document.querySelectorAll("dl")];
    expect(plain && getComputedStyle(plain).borderTopWidth).toBe("0px");
    expect(divided && getComputedStyle(divided).borderTopWidth).toBe("1px");
  });

  it("has a skeleton of as many rows as asked", () => {
    // when
    const { container } = render(<DescriptionListSkeleton rows={2} />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(2);
  });
});
