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
  it("shows every field empty, with its hints, alcohol in percent, and one 750 ml format without a price", async () => {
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
    expect(form.getByRole("combobox", { name: "Size" }).textContent).toBe("750 ml");
    expect((form.getByLabelText("Price") as HTMLInputElement).value).toBe("");
    expect(form.getByText("VAT included.")).toBeDefined();
    expect(form.getByRole("button", { name: "Save" })).toHaveProperty("disabled", true);
    expect(form.getByRole("link", { name: "Cancel" })).toBeDefined();
  });

  it("offers the sizes a wine is sold in, and up to 20 formats", async () => {
    // given
    const user = userEvent.setup();
    const form = await openWineForm();

    // when
    await user.click(form.getByRole("combobox", { name: "Size" }));
    const options = await screen.findAllByRole("option");
    await user.keyboard("{Escape}");
    for (let added = 1; added < 20; added += 1) {
      await user.click(form.getByRole("button", { name: "Add a format" }));
    }

    // then
    expect(options.map((each) => each.textContent)).toEqual([
      "375 ml",
      "500 ml",
      "750 ml",
      "Magnum, 1.5 l",
      "Case of 6 x 750 ml",
      "Case of 12 x 750 ml",
      "Other",
    ]);
    expect(form.getByRole("button", { name: "Add a format" })).toHaveProperty("disabled", true);
    expect(form.getByText("Up to 20 formats.")).toBeDefined();
  });

  it("takes up to 10 grapes, saying so", async () => {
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
});
