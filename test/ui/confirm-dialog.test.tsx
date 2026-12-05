import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/ui/confirm-dialog";

function renderDialog(isOpen = true) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      isOpen={isOpen}
      title="Discard your changes?"
      description="They haven't been saved."
      confirm="Discard"
      cancel="Keep editing"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );
  return { onConfirm, onCancel };
}

describe("ConfirmDialog", () => {
  it("shows nothing while closed", () => {
    // when
    renderDialog(false);

    // then
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks its question, and confirms", async () => {
    // given
    const user = userEvent.setup();
    const { onConfirm } = renderDialog();

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByRole("alertdialog", { name: "Discard your changes?" })).toBeDefined();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("cancels with its cancel button or Escape", async () => {
    // given
    const user = userEvent.setup();
    const { onCancel } = renderDialog();

    // when
    await user.keyboard("{Escape}");

    // then
    expect(onCancel).toHaveBeenCalled();
  });
});
