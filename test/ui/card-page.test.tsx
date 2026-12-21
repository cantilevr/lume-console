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

  it("shows media in a box beside its title and line", () => {
    // when
    render(
      <CardPage
        media={<svg data-testid="media" />}
        title="Claude"
        description="claude.ai"
        smallPrint="Português · English"
      >
        <button>Allow</button>
      </CardPage>,
    );

    // then
    const media = screen.getByTestId("media").parentElement;
    const heading = screen.getByRole("heading", { level: 1, name: "Claude" });
    expect(media?.getBoundingClientRect().width).toBe(40);
    expect(media?.getBoundingClientRect().right).toBeLessThan(heading.getBoundingClientRect().left);
    expect(screen.getByText("claude.ai")).toBeDefined();
  });

  it("shows only its title and line, with no content or fine print, when it has none", () => {
    // when
    render(
      <CardPage title="This request has expired" description="Start again from your agent." />,
    );

    // then
    expect(screen.getByRole("heading", { name: "This request has expired" })).toBeDefined();
    expect(document.querySelector("[data-slot=card-content]")).toBeNull();
    expect(document.querySelector("p.text-xs")).toBeNull();
  });

  it("shows only a spinner in its card while pending", () => {
    // when
    render(<CardPage isPending smallPrint="Português · English" />);

    // then
    expect(screen.getByRole("status", { name: "Loading" })).toBeDefined();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Português · English")).toBeDefined();
  });

  it("shows its footer's actions side by side, each as wide", () => {
    // when
    render(
      <CardPage
        title="Claude"
        description="claude.ai"
        footer={
          <>
            <button>Cancel</button>
            <button>Allow</button>
          </>
        }
      />,
    );

    // then
    const cancel = screen.getByRole("button", { name: "Cancel" }).getBoundingClientRect();
    const allow = screen.getByRole("button", { name: "Allow" }).getBoundingClientRect();
    expect(cancel.top).toBe(allow.top);
    expect(cancel.width).toBe(allow.width);
    expect(document.querySelector("[data-slot=card-footer]")).not.toBeNull();
  });
});
