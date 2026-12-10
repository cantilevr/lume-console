import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm, winesPath } from "./wine-form";
import { TagsField } from "@/platform/forms/tags-field";
import { changeLanguage } from "@/platform/i18n/language";
import { api, refuse } from "@/platform/testing/api";

type Options = {
  grapes?: string[];
  max?: number;
  isSaving?: boolean;
};

function renderGrapes({ grapes = [], max = 10, isSaving = false }: Options = {}) {
  renderWineForm(
    (form) => (
      <TagsField
        form={form}
        name="grapes"
        label="Grapes"
        description="Press Enter after each."
        max={max}
        maxText={`Up to ${max} grapes.`}
        duplicateText="This grape is already listed."
      />
    ),
    { defaults: { grapes }, isSaving },
  );
}

function grapesInput() {
  return screen.getByLabelText("Grapes");
}

function chips() {
  return screen
    .queryAllByRole("button", { name: /^Remove / })
    .map((button) => button.parentElement?.textContent);
}

async function save() {
  const sent = recordAdds();
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  return sent[0].grapes;
}

describe("TagsField", () => {
  it("shows its value as chips, and its description", () => {
    // when
    renderGrapes({ grapes: ["Touriga Nacional", "Baga"] });

    // then
    expect(chips()).toEqual(["Touriga Nacional", "Baga"]);
    expect(screen.getByText("Press Enter after each.").id).toBe(
      grapesInput().getAttribute("aria-describedby"),
    );
  });

  it("adds what's typed on Enter, a comma, or leaving it, trimmed, in the order typed", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes();

    // when
    await user.type(grapesInput(), " Touriga Nacional {Enter}Baga,Tinta Roriz");
    await user.tab();

    // then
    expect(chips()).toEqual(["Touriga Nacional", "Baga", "Tinta Roriz"]);
    expect(await save()).toEqual(["Touriga Nacional", "Baga", "Tinta Roriz"]);
  });

  it("removes the last chip on Backspace in an empty input", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Touriga Nacional", "Baga"] });

    // when
    await user.type(grapesInput(), "{Backspace}");

    // then
    expect(chips()).toEqual(["Touriga Nacional"]);
  });

  it("removes a chip with its button, and moves focus to the input", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Touriga Nacional", "Baga"] });

    // when
    await user.click(screen.getByRole("button", { name: "Remove Touriga Nacional" }));

    // then
    expect(chips()).toEqual(["Baga"]);
    expect(document.activeElement).toBe(grapesInput());
    expect(await save()).toEqual(["Baga"]);
  });

  it("doesn't add a grape already listed, case and accents ignored, and says so", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Tinto Cão"] });

    // when
    await user.type(grapesInput(), "tinto cao{Enter}");

    // then
    expect(chips()).toEqual(["Tinto Cão"]);
    expect(screen.getByText("This grape is already listed.")).toBeDefined();
    expect(grapesInput()).toHaveProperty("value", "tinto cao");
    expect(grapesInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("drops the duplicate's sentence as you type", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Baga"] });
    await user.type(grapesInput(), "baga{Enter}");

    // when
    await user.type(grapesInput(), "{Backspace}");

    // then
    expect(screen.queryByText("This grape is already listed.")).toBeNull();
  });

  it("disables its input at its max, saying so in place of the description", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Touriga Nacional"], max: 2 });

    // when
    await user.type(grapesInput(), "Baga{Enter}");

    // then
    expect(grapesInput()).toHaveProperty("disabled", true);
    expect(screen.getByText("Up to 2 grapes.")).toBeDefined();
    expect(screen.queryByText("Press Enter after each.")).toBeNull();
  });

  it("shows a grape refused before sending under it, and marks its chip", async () => {
    // given
    const user = userEvent.setup();
    renderGrapes({ grapes: ["Baga", "T".repeat(121)] });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    const refused = screen.getByRole("button", { name: `Remove ${"T".repeat(121)}` }).parentElement;
    expect(refused?.dataset.variant).toBe("destructive");
  });

  it("shows the API's refusal on grapes under it", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "grapes", code: "cellar.grapes.too_many", params: { max: 10 } }],
      }),
    );
    renderGrapes({ grapes: ["Baga"] });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 10 grapes.")).toBeDefined();
    expect(grapesInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("is read-only while saving, its chips' buttons off", () => {
    // when
    renderGrapes({ grapes: ["Baga"], isSaving: true });

    // then
    expect(grapesInput()).toHaveProperty("readOnly", true);
    expect(screen.getByRole("button", { name: "Remove Baga" })).toHaveProperty("disabled", true);
  });

  it("names its chips' buttons in Portuguese", async () => {
    // given
    await changeLanguage("pt");

    // when
    renderGrapes({ grapes: ["Baga"] });

    // then
    expect(within(document.body).getByRole("button", { name: "Remover Baga" })).toBeDefined();
  });
});
