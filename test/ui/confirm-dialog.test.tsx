import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog, ConfirmDialogLine } from "@/ui/confirm-dialog";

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

  it("describes itself with its description and the lines under it", () => {
    // when
    render(
      <ConfirmDialog
        isOpen
        title="Remove English?"
        description="Texts in English are kept, hidden."
        confirm="Remove"
        cancel="Cancel"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      >
        <ConfirmDialogLine>3 published wines go back to drafts.</ConfirmDialogLine>
      </ConfirmDialog>,
    );

    // then
    expect(
      screen.getByRole("alertdialog", {
        description:
          /^Texts in English are kept, hidden\.\s*3 published wines go back to drafts\.$/,
      }),
    ).toBeDefined();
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

  it("can't be cancelled while pending", async () => {
    // given
    const user = userEvent.setup();
    const { onCancel } = renderDialog(true, { isPending: true, showsSpinner: false });

    // when
    await user.keyboard("{Escape}");

    // then
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Keep editing" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("asks without a description, with a confirm button that isn't destructive", () => {
    // when
    render(
      <ConfirmDialog
        isOpen
        title="Save your changes before publishing?"
        confirm="Save and publish"
        cancel="Cancel"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        isDestructive={false}
      />,
    );

    // then
    const dialog = screen.getByRole("alertdialog", {
      name: "Save your changes before publishing?",
    });
    expect(dialog.getAttribute("aria-describedby")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Save and publish" }).getAttribute("data-variant"),
    ).toBe("default");
  });

  it("gives focus back to what had it when it opened", async () => {
    // given
    const user = userEvent.setup();
    function Opener() {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <>
          <button onClick={() => setIsOpen(true)}>Remove</button>
          <ConfirmDialog
            isOpen={isOpen}
            title="Remove the logo?"
            description="The initials are shown."
            confirm="Remove"
            cancel="Cancel"
            onConfirm={() => setIsOpen(false)}
            onCancel={() => setIsOpen(false)}
          />
        </>
      );
    }
    render(<Opener />);
    await user.click(screen.getByRole("button", { name: "Remove" }));

    // when
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove" })),
    );
  });

  it("gives focus to what its owner focuses as it closes, when its owner focuses something", async () => {
    // given
    const user = userEvent.setup();
    const openerFocused = vi.fn();
    function Opener() {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <>
          <input aria-label="Price" />
          <button onClick={() => setIsOpen(true)} onFocus={openerFocused}>
            Publish
          </button>
          <ConfirmDialog
            isOpen={isOpen}
            title="Save your changes before publishing?"
            confirm="Save and publish"
            cancel="Cancel"
            onConfirm={() => setIsOpen(false)}
            onCancel={() => setIsOpen(false)}
            focusOnClose={async () => {
              await new Promise((resolve) => setTimeout(resolve));
              screen.getByLabelText("Price").focus();
            }}
          />
        </>
      );
    }
    render(<Opener />);
    await user.click(screen.getByRole("button", { name: "Publish" }));
    openerFocused.mockClear();

    // when
    await user.click(screen.getByRole("button", { name: "Save and publish" }));

    // then
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Price")));
    expect(openerFocused).not.toHaveBeenCalled();
  });

  it("gives focus back to what had it when it opened, when its owner focuses nothing", async () => {
    // given
    const user = userEvent.setup();
    function Opener() {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <>
          <button onClick={() => setIsOpen(true)}>Publish</button>
          <ConfirmDialog
            isOpen={isOpen}
            title="Save your changes before publishing?"
            confirm="Save and publish"
            cancel="Cancel"
            onConfirm={() => setIsOpen(false)}
            onCancel={() => setIsOpen(false)}
            focusOnClose={() => Promise.resolve()}
          />
        </>
      );
    }
    render(<Opener />);
    await user.click(screen.getByRole("button", { name: "Publish" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save and publish" }));

    // then
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Publish" })),
    );
  });
});
