import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarPage } from "@/ui/bar-page";

describe("BarPage", () => {
  it("shows a bar with the brand and what's beside it, and the page under it as main", () => {
    // when
    render(
      <BarPage brand="lume" aside="ana@casa.pt">
        <h1>Choose an account</h1>
      </BarPage>,
    );

    // then
    expect(screen.getByRole("banner").textContent).toBe("lumeana@casa.pt");
    expect(screen.getByRole("main").textContent).toBe("Choose an account");
  });

  it("fills the screen", () => {
    // when
    render(
      <BarPage brand="lume" aside="ana@casa.pt">
        {null}
      </BarPage>,
    );

    // then
    expect(screen.getByRole("main").getBoundingClientRect().bottom).toBe(window.innerHeight);
  });
});
