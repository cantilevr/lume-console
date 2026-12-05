import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderEditingForm } from "./editing-form";
import { confirmLeaving } from "@/platform/forms/leaving";

async function changeTheForm() {
  const user = userEvent.setup();
  const rendered = renderEditingForm();
  await user.type(await screen.findByLabelText("Name"), "!");
  return { ...rendered, user };
}

describe("LeaveGuard", () => {
  it("lets you leave a form you haven't changed", async () => {
    // given
    const user = userEvent.setup();
    const { router } = renderEditingForm();

    // when
    await user.click(await screen.findByRole("link", { name: "Elsewhere" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/elsewhere"));
  });

  it("asks before you leave with unsaved changes, and Keep editing stays", async () => {
    // given
    const { router, user } = await changeTheForm();
    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });

    // when
    await user.click(screen.getByRole("button", { name: "Keep editing" }));

    // then
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    expect(router.state.location.pathname).toBe("/form");
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Casa Ferreira!");
  });

  it("leaves on Discard", async () => {
    // given
    const { router, user } = await changeTheForm();
    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });

    // when
    await user.click(within(dialog).getByRole("button", { name: "Discard" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/elsewhere"));
  });

  it("answers what you chose when an action asks before leaving", async () => {
    // given
    const { user } = await changeTheForm();

    // when
    const leaving = confirmLeaving();
    const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });
    await user.click(within(dialog).getByRole("button", { name: "Discard" }));

    // then
    await expect(leaving).resolves.toBe(true);
  });

  it("answers at once when no form has changes", async () => {
    // given
    renderEditingForm();
    await screen.findByLabelText("Name");

    // when
    const leaving = confirmLeaving();

    // then
    await expect(leaving).resolves.toBe(true);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
