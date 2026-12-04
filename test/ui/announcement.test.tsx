import "@/ui/index.css";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Announcement } from "@/ui/announcement";

function region() {
  return document.querySelector("[aria-live=polite]") as HTMLElement;
}

describe("Announcement", () => {
  it("is on the page before it says anything", () => {
    // when
    render(<Announcement message="" round={0} />);

    // then
    expect(region().textContent).toBe("");
  });

  it("says its message politely, a moment after it's given", async () => {
    // when
    render(<Announcement message="Send again in 60 seconds" round={1} />);

    // then
    expect(region().textContent).toBe("");
    expect(await screen.findByText("Send again in 60 seconds")).toBe(region());
  });

  it("says the same message again on a new round", async () => {
    // given
    const { rerender } = render(<Announcement message="Send again in 60 seconds" round={1} />);
    await screen.findByText("Send again in 60 seconds");

    // when
    rerender(<Announcement message="Send again in 60 seconds" round={2} />);

    // then
    expect(region().textContent).toBe("");
    await waitFor(() => expect(region().textContent).toBe("Send again in 60 seconds"));
  });

  it("can't be seen", () => {
    // when
    render(<Announcement message="Send again in 60 seconds" round={1} />);

    // then
    expect(region().getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });
});
