import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PageError } from "@/platform/errors/page-error";

describe("PageError", () => {
  it("leaves any failure that isn't No access to the error page above it", () => {
    // given
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failure = new Error("a bug");

    // when
    const draw = () => render(<PageError error={failure} reset={vi.fn()} />);

    // then
    expect(draw).toThrow(failure);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
