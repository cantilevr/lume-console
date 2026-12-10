import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAddingForm } from "./adding-form";
import { anAnswer, recordSaves, renderEditingForm } from "./editing-form";

async function renderForm(user = userEvent.setup()) {
  renderEditingForm();
  await screen.findByLabelText("Name");
  return user;
}

describe("FormActions", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("has Save disabled and no Discard until something changes", async () => {
    // when
    await renderForm();

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
  });

  it("turns Save on and shows Discard once you type", async () => {
    // given
    const user = await renderForm();

    // when
    await user.type(screen.getByLabelText("Name"), "!");

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("button", { name: "Discard" })).toBeDefined();
  });

  it("puts back the values the form opened with on Discard", async () => {
    // given
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Casa Ferreira");
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("counts typing a value back as no change", async () => {
    // given
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await user.type(screen.getByLabelText("Name"), "{Backspace}");

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  });

  it("says Saved beside Save for 3 seconds", async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    recordSaves([anAnswer({ name: "Casa Ferreira!" })]);
    const user = await renderForm(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
    vi.advanceTimersByTime(3000);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(""));
  });

  it("keeps focus where it was after saving", async () => {
    // given
    recordSaves([anAnswer({ name: "Casa Ferreira!" })]);
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await user.keyboard("{Enter}");

    // then
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("doesn't say Saved again after you discard what you typed since", async () => {
    // given
    recordSaves([anAnswer({ name: "Casa Ferreira!" })]);
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
    await user.type(screen.getByLabelText("Name"), "?");

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("says Saved for 3 seconds from the latest save", async () => {
    // given
    vi.useFakeTimers({ shouldAdvanceTime: true });
    recordSaves([anAnswer({ name: "Casa Ferreira!" }), anAnswer({ name: "Casa Ferreira!?" })]);
    const user = await renderForm(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
    vi.advanceTimersByTime(2000);

    // when
    await user.type(screen.getByLabelText("Name"), "?");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
    vi.advanceTimersByTime(2000);

    // then
    expect(screen.getByRole("status").textContent).toBe("Saved");
  });

  it("shows Cancel in place of Discard in a form that adds, with Save off until something's typed", async () => {
    // given
    const user = userEvent.setup();
    renderAddingForm();
    const save = await screen.findByRole("button", { name: "Save" });
    expect(save.hasAttribute("disabled")).toBe(true);

    // when
    await user.type(screen.getByLabelText("Producer"), "Niepoort");

    // then
    expect(save.hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("link", { name: "Cancel" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
  });
});
