import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Reference } from "@/platform/errors/reference";

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";

describe("Reference", () => {
  it("shows the first 8 characters of the trace id", () => {
    // when
    render(<Reference traceId={traceId} />);

    // then
    expect(screen.getByText(/Reference/).textContent).toBe("Reference: 4bf92f35");
  });

  it("copies all of it", async () => {
    // given
    const user = userEvent.setup();
    render(<Reference traceId={traceId} />);

    // when
    await user.click(screen.getByRole("button", { name: "Copy reference" }));

    // then
    expect(await navigator.clipboard.readText()).toBe(traceId);
    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();
  });
});
