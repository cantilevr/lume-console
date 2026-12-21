import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Consent, ConsentLine, ConsentQuestion } from "@/ui/consent";

describe("Consent", () => {
  it("shows its question in medium weight, and its lines under it", () => {
    // when
    render(
      <Consent>
        <ConsentQuestion>Claude wants to work in Casa Ferreira as you.</ConsentQuestion>
        <ConsentLine>It will return to claude.ai.</ConsentLine>
      </Consent>,
    );

    // then
    const question = screen.getByText("Claude wants to work in Casa Ferreira as you.");
    const line = screen.getByText("It will return to claude.ai.");
    expect(getComputedStyle(question).fontWeight).toBe("500");
    expect(question.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      line.getBoundingClientRect().top,
    );
  });
});
