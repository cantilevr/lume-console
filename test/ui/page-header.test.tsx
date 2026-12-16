import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";

describe("PageHeader", () => {
  it("shows its title as the page's heading, with its image, line, badge and actions", () => {
    // when
    render(
      <PageHeader
        title="Casa Ferreira"
        image={<span>CF</span>}
        description="Your account"
        badge={<span>Draft</span>}
        actions={<button>Edit details</button>}
      />,
    );

    // then
    expect(screen.getByRole("heading", { level: 1, name: "Casa Ferreira" })).toBeDefined();
    expect(screen.getByText("CF")).toBeDefined();
    expect(screen.getByText("Your account")).toBeDefined();
    expect(screen.getByText("Draft")).toBeDefined();
    expect(screen.getByRole("button", { name: "Edit details" })).toBeDefined();
  });

  it("takes a part as its line", () => {
    // when
    render(
      <PageHeader title="Wines" description={<a href="/shared-link">Set the shared link</a>} />,
    );

    // then
    expect(screen.getByRole("link", { name: "Set the shared link" })).toBeDefined();
  });

  it("shows only its title when given nothing else", () => {
    // when
    const { container } = render(<PageHeader title="Details" />);

    // then
    expect(screen.getByRole("heading", { level: 1, name: "Details" })).toBeDefined();
    expect(container.textContent).toBe("Details");
  });

  it("has a skeleton, with a place for its image when it has one", () => {
    // when
    const { container } = render(
      <>
        <PageHeaderSkeleton hasImage />
        <PageHeaderSkeleton />
      </>,
    );

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(3);
  });

  it("has a skeleton with a place for its line when it has one", () => {
    // when
    const { container } = render(<PageHeaderSkeleton hasDescription />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(2);
  });
});
