import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";

function Title() {
  const ref = useFocusOnMount<HTMLHeadingElement>();

  return (
    <h1 ref={ref} tabIndex={-1}>
      Couldn't sign you in
    </h1>
  );
}

describe("useFocusOnMount", () => {
  it("focuses its element once it's drawn", () => {
    // when
    render(<Title />);

    // then
    expect(document.activeElement).toBe(screen.getByRole("heading"));
  });
});
