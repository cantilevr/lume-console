import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { heightOf, pointers, setPointer } from "./control-height";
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
    const { container } = render(<PageHeaderSkeleton line="text" />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(2);
  });

  it("lines its actions up with its title when it has no image", () => {
    // when
    render(
      <PageHeader
        title="Wines"
        description={<button>Copy</button>}
        actions={<button>Add a wine</button>}
      />,
    );

    // then
    const title = screen.getByRole("heading", { level: 1 }).getBoundingClientRect();
    const action = screen.getByRole("button", { name: "Add a wine" }).getBoundingClientRect();
    expect(action.top).toBe(title.top);
  });
});

describe.each(pointers)(
  "PageHeaderSkeleton's line of a control with a $pointer",
  ({ pointer, height }) => {
    it(`is ${height}px tall`, () => {
      // given
      setPointer(pointer);

      // when
      const { container } = render(<PageHeaderSkeleton line="control" />);

      // then
      const [, line] = container.querySelectorAll("[data-slot=skeleton]");
      expect(line && heightOf(line)).toBe(height);
    });
  },
);
