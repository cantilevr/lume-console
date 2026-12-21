import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FailureAlert } from "@/ui/failure-alert";

describe("FailureAlert", () => {
  it("announces its message", () => {
    // when
    render(<FailureAlert message="Couldn't save." />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("Couldn't save.");
  });

  it("shows its footer under the message", () => {
    // when
    render(<FailureAlert message="Couldn't save." footer="Reference: 4bf92f35" />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("Couldn't save.Reference: 4bf92f35");
  });

  it("draws its link after the message, before the footer", () => {
    // when
    render(
      <FailureAlert
        message="You already have this wine."
        link={<a href="/wines/1">Open it</a>}
        footer="Reference: 4bf92f35"
      />,
    );

    // then
    expect(screen.getByRole("alert").textContent).toBe(
      "You already have this wine.Open itReference: 4bf92f35",
    );
    expect(screen.getByRole("link", { name: "Open it" }).getAttribute("href")).toBe("/wines/1");
  });
});
