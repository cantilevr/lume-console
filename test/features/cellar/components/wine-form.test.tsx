import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anOwner } from "../../../builders/people";
import { renderRoute } from "@/platform/testing/render-route";

async function openWineForm() {
  const owner = anOwner({ products: ["cellar"] });
  const [account] = owner.accounts;
  renderRoute(`/accounts/${account.id}/cellar/wines/new`, { as: owner });
  await screen.findByRole("heading", { level: 1, name: "Add a wine" });
  return within(screen.getByRole("main"));
}

describe("WineForm", () => {
  it("shows every field empty, with its hints, and alcohol in percent", async () => {
    // when
    const form = await openWineForm();

    // then
    for (const label of ["Producer", "Name", "Region", "Grapes", "Vintage", "Alcohol"]) {
      expect((form.getByLabelText(label) as HTMLInputElement).value).toBe("");
    }
    expect(form.getByLabelText("Tasting notes").tagName).toBe("TEXTAREA");
    expect(form.getByText("Press Enter after each.")).toBeDefined();
    expect(form.getByText("Leave empty for a non-vintage wine.")).toBeDefined();
    expect(form.getByText("%")).toBeDefined();
    expect(form.getByRole("button", { name: "Save" })).toHaveProperty("disabled", true);
    expect(form.getByRole("link", { name: "Cancel" })).toBeDefined();
  });

  it("takes up to 10 grapes", async () => {
    // given
    const user = userEvent.setup();
    const form = await openWineForm();
    const grapes = Array.from({ length: 10 }, (_, index) => `Grape ${index + 1}`);

    // when
    await user.type(form.getByLabelText("Grapes"), grapes.map((grape) => `${grape},`).join(""));

    // then
    expect(form.getByText("Up to 10 grapes.")).toBeDefined();
    expect(form.getByLabelText("Grapes").getAttribute("aria-disabled")).toBe("true");
  });

  it("refuses a grape listed twice", async () => {
    // given
    const user = userEvent.setup();
    const form = await openWineForm();

    // when
    await user.type(form.getByLabelText("Grapes"), "Tinto Cão{Enter}tinto cao{Enter}");

    // then
    expect(form.getByText("This grape is already listed.")).toBeDefined();
  });

  it("explains a vintage that isn't a year", async () => {
    // given
    const user = userEvent.setup();
    const form = await openWineForm();

    // when
    await user.type(form.getByLabelText("Vintage"), "20a0");
    await user.tab();

    // then
    expect(await form.findByText("Enter a year from 1800 to next year.")).toBeDefined();
  });
});
