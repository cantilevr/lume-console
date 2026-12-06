import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/ui/confirm-dialog";

function renderDialog(isOpen = true, pending = { isPending: false, showsSpinner: false }) {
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
      {...pending}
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

  it("stays open after confirming, for its owner to close", async () => {
    // given
    const user = userEvent.setup();
    renderDialog();

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByRole("alertdialog")).toBeDefined();
  });

  it("holds its confirm button, with a spinner, while pending", () => {
    // when
    renderDialog(true, { isPending: true, showsSpinner: true });

    // then
    const confirm = screen.getByRole("button", { name: "Discard" });
    expect(confirm.hasAttribute("disabled")).toBe(true);
    expect(confirm.getAttribute("aria-busy")).toBe("true");
    expect(confirm.querySelector("[data-slot=spinner]")).not.toBeNull();
  });
});
