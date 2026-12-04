import "@/ui/index.css";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Announcement } from "@/ui/announcement";

describe("Announcement", () => {
  it("says its message politely, once it's on the page", async () => {
    // when
    render(<Announcement message="Send again in 60 seconds" />);

    // then
    const region = document.querySelector("[aria-live=polite]");
    expect(region?.textContent).toBe("");
    expect(await screen.findByText("Send again in 60 seconds")).toBe(region);
  });

  it("can't be seen", () => {
    // when
    render(<Announcement message="Send again in 60 seconds" />);

    // then
    const region = document.querySelector("[aria-live=polite]") as HTMLElement;
    expect(region.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });
});
