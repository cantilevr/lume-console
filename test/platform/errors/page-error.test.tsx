import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PageError } from "@/platform/errors/page-error";

describe("PageError", () => {
  it("shows the router's own error for any failure that isn't No access", () => {
    // when
    render(<PageError error={new Error("a bug")} reset={vi.fn()} />);

    // then
    expect(screen.getByText("Something went wrong!")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "No access" })).toBeNull();
  });
});
