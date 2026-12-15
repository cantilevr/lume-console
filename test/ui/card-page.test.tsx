import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { CardPage } from "@/ui/card-page";

describe("CardPage", () => {
  it("shows its title as the page's heading, its line, content and small print", () => {
    // when
    render(
      <CardPage
        icon={<svg data-testid="icon" />}
        title="Check your email"
        description="We sent a sign-in link to ana@casa.pt."
        finePrint="By signing in, you accept the terms."
        smallPrint="Português · English"
      >
        <button>Send again</button>
      </CardPage>,
    );

    // then
    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "Check your email" })).toBeDefined();
    expect(screen.getByTestId("icon")).toBeDefined();
    expect(screen.getByText("We sent a sign-in link to ana@casa.pt.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Send again" })).toBeDefined();
    const finePrint = screen.getByText("By signing in, you accept the terms.");
    const smallPrint = screen.getByText("Português · English");
    expect(finePrint.compareDocumentPosition(smallPrint)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("gives its title to a ref, so it can take focus", () => {
    // given
    const titleRef = createRef<HTMLHeadingElement>();
    render(
      <CardPage title="Check your email" titleRef={titleRef} description="" finePrint="">
        {null}
      </CardPage>,
    );

    // when
    titleRef.current?.focus();

    // then
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Check your email" }));
  });

  it("shows only its content, fine print and small print when it has no title", () => {
    // when
    render(
      <CardPage finePrint="By signing in, you accept the terms." smallPrint="Português · English">
        <p>Signing you in…</p>
      </CardPage>,
    );

    // then
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Signing you in…")).toBeDefined();
    expect(screen.getByText("By signing in, you accept the terms.")).toBeDefined();
    expect(screen.getByText("Português · English")).toBeDefined();
  });
});
