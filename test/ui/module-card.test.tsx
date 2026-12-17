import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModuleCard, ModuleCardSkeleton } from "@/ui/module-card";

describe("ModuleCard", () => {
  it("shows the module's name as a heading, its figures and its link", () => {
    // when
    render(
      <ModuleCard
        icon={<svg aria-hidden="true" />}
        name="Cellar"
        figures="12 published, 3 drafts"
        link={<a href="/wines">Open Cellar</a>}
      />,
    );

    // then
    expect(screen.getByRole("heading", { level: 2, name: "Cellar" })).toBeDefined();
    expect(screen.getByText("12 published, 3 drafts")).toBeDefined();
    expect(screen.getByRole("link", { name: "Open Cellar" }).getAttribute("href")).toBe("/wines");
  });

  it("shows its action beside its name", () => {
    // when
    render(
      <ModuleCard
        icon={null}
        name="Cellar"
        figures="No wines yet."
        link={<a href="/wines">Open Cellar</a>}
        action={<a href="/wines/new">Add a wine</a>}
      />,
    );

    // then
    const action = screen.getByRole("link", { name: "Add a wine" });
    expect(action.getAttribute("href")).toBe("/wines/new");
    expect(action.closest("[data-slot=card-header]")).not.toBeNull();
  });

  it("shows its line between its figures and its link", () => {
    // when
    render(
      <ModuleCard
        icon={null}
        name="Cellar"
        figures="12 published, 3 drafts"
        line="cellar.lumeserve.com/quinta-x"
        link={<a href="/wines">Open Cellar</a>}
      />,
    );

    // then
    expect(
      screen.getByText("cellar.lumeserve.com/quinta-x").closest("[data-slot=card-content]"),
    ).not.toBeNull();
  });

  it("shows a bar in place of its figures while they load", () => {
    // when
    const { container } = render(
      <ModuleCard icon={null} name="Cellar" link={<a href="/wines">Open Cellar</a>} />,
    );

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Open Cellar" })).toBeDefined();
  });

  it("has a skeleton with a place for its name, its figures, its line and its link", () => {
    // when
    const { container } = render(<ModuleCardSkeleton />);

    // then
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });

  it("is as wide as its skeleton", () => {
    // when
    render(
      <>
        <div data-testid="card">
          <ModuleCard icon={null} name="Cellar" figures="1" link={<a href="/">Open</a>} />
        </div>
        <div data-testid="skeleton">
          <ModuleCardSkeleton />
        </div>
      </>,
    );

    // then
    const card = screen.getByTestId("card").firstElementChild?.getBoundingClientRect();
    const skeleton = screen.getByTestId("skeleton").firstElementChild?.getBoundingClientRect();
    expect(card?.width).toBe(skeleton?.width);
  });
});
