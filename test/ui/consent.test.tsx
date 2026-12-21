import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Consent, ConsentActions, ConsentLine, ConsentQuestion } from "@/ui/consent";

describe("Consent", () => {
  it("shows its question, its lines under it, and its actions side by side, each as wide", () => {
    // when
    render(
      <Consent>
        <ConsentQuestion>Claude wants to work in Casa Ferreira as you.</ConsentQuestion>
        <ConsentLine>It will return to claude.ai.</ConsentLine>
        <ConsentActions>
          <button>Cancel</button>
          <button>Allow</button>
        </ConsentActions>
      </Consent>,
    );

    // then
    const question = screen.getByText("Claude wants to work in Casa Ferreira as you.");
    const line = screen.getByText("It will return to claude.ai.");
    expect(getComputedStyle(question).fontWeight).toBe("500");
    expect(question.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      line.getBoundingClientRect().top,
    );
    const cancel = screen.getByRole("button", { name: "Cancel" }).getBoundingClientRect();
    const allow = screen.getByRole("button", { name: "Allow" }).getBoundingClientRect();
    expect(cancel.top).toBe(allow.top);
    expect(cancel.width).toBe(allow.width);
  });
});
