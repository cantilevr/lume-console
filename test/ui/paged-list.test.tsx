import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PagedList } from "@/ui/paged-list";

describe("PagedList", () => {
  it("shows its count above the list, and nothing under it by default", () => {
    // when
    const { container } = render(
      <PagedList count="128 wines">
        <ul aria-label="Wines" />
      </PagedList>,
    );

    // then
    const list = container.querySelector("[data-slot=paged-list]");
    expect(Array.from(list?.children ?? [], (child) => child.textContent)).toEqual([
      "128 wines",
      "",
    ]);
    expect(list?.children[1]).toBe(screen.getByRole("list", { name: "Wines" }));
  });

  it("shows its failure, then the way to load more, under the list", () => {
    // when
    const { container } = render(
      <PagedList
        count="128 wines"
        failure={<p>Couldn't load more.</p>}
        more={<button>Load more</button>}
      >
        <ul aria-label="Wines" />
      </PagedList>,
    );

    // then
    const list = container.querySelector("[data-slot=paged-list]");
    expect(Array.from(list?.children ?? [], (child) => child.textContent).slice(2)).toEqual([
      "Couldn't load more.",
      "Load more",
    ]);
  });

  it("centres the way to load more", () => {
    // when
    render(
      <PagedList count="128 wines" more={<button>Load more</button>}>
        <ul aria-label="Wines" />
      </PagedList>,
    );

    // then
    const more = screen.getByRole("button", { name: "Load more" }).getBoundingClientRect();
    const list = screen.getByRole("list", { name: "Wines" }).getBoundingClientRect();
    expect(Math.abs(more.left - list.left - (list.right - more.right))).toBeLessThanOrEqual(1);
  });
});
