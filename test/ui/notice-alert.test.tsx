import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NoticeAlert } from "@/ui/notice-alert";

describe("NoticeAlert", () => {
  it("announces its message, with its action beside it", async () => {
    // given
    const onAction = vi.fn();
    const user = userEvent.setup();
    render(
      <NoticeAlert message="Changed elsewhere." action="Load the latest" onAction={onAction} />,
    );

    // when
    await user.click(screen.getByRole("button", { name: "Load the latest" }));

    // then
    expect(screen.getByRole("alert").textContent).toBe("Changed elsewhere.Load the latest");
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("draws a link given in place of its button", () => {
    // when
    render(<NoticeAlert message="No WhatsApp yet." link={<a href="/details">Add WhatsApp</a>} />);

    // then
    const link = screen.getByRole("link", { name: "Add WhatsApp" });
    expect(link.getAttribute("href")).toBe("/details");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("announces its message alone when it has no action", () => {
    // when
    render(<NoticeAlert message="No WhatsApp yet." link={false} />);

    // then
    expect(screen.getByRole("alert").textContent).toBe("No WhatsApp yet.");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
