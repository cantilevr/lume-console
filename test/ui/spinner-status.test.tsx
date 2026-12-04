import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpinnerStatus } from "@/ui/spinner-status";

describe("SpinnerStatus", () => {
  it("is an empty status until it's shown", () => {
    // when
    render(<SpinnerStatus label="Signing you in…" isShown={false} />);

    // then
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("shows the spinner and its label once shown, saying only the label", () => {
    // when
    render(<SpinnerStatus label="Signing you in…" isShown />);

    // then
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Signing you in…");
    expect(status.querySelector("[data-slot=spinner]")?.getAttribute("aria-hidden")).toBe("true");
  });
});
