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
});
