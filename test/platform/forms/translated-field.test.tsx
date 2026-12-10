import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm } from "./wine-form";
import { TranslatedField } from "@/platform/forms/translated-field";
import type { Language } from "@/platform/i18n/language";

type Options = {
  languages?: Language[];
  name?: Record<string, string> | null;
  isSaving?: boolean;
};

function renderName({ languages = ["pt"], name = null, isSaving = false }: Options = {}) {
  renderWineForm(
    (form) => <TranslatedField form={form} name="name" label="Name" languages={languages} />,
    { defaults: { name }, isSaving },
  );
}

function renderNotes(languages: Language[] = ["pt"]) {
  renderWineForm(
    (form) => (
      <TranslatedField
        form={form}
        name="notes"
        label="Tasting notes"
        languages={languages}
        isMultiline
      />
    ),
    { defaults: { notes: { pt: "Frutos vermelhos." } } },
  );
}

async function save() {
  const sent = recordAdds();
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  return sent[0];
}

describe("TranslatedField", () => {
  it.each<[Language, string]>([
    ["pt", "Reserva"],
    ["en", "Reserve"],
  ])("shows the text in the account's one language, %s, as a plain field", (language, text) => {
    // when
    renderName({ languages: [language], name: { pt: "Reserva", en: "Reserve" } });

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe(text);
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it.each<[Language, Record<string, string>]>([
    ["pt", { pt: "Reserva" }],
    ["en", { en: "Reserva" }],
  ])("sends what's typed in the account's one language, %s", async (language, sent) => {
    // given
    const user = userEvent.setup();
    renderName({ languages: [language] });

    // when
    await user.type(screen.getByLabelText("Name"), "Reserva");

    // then
    expect((await save()).name).toEqual(sent);
  });

  it("keeps the text of a language the account doesn't write in", async () => {
    // given
    const user = userEvent.setup();
    renderName({ name: { pt: "Reserva", en: "Reserve" } });

    // when
    await user.type(screen.getByLabelText("Name"), " Especial");

    // then
    expect((await save()).name).toEqual({ pt: "Reserva Especial", en: "Reserve" });
  });

  it("sends null once emptied, with no other language held", async () => {
    // given
    const user = userEvent.setup();
    renderName({ name: { pt: "Reserva" } });

    // when
    await user.clear(screen.getByLabelText("Name"));

    // then
    expect((await save()).name).toBeNull();
  });

  it("shows a text refused before sending under it", async () => {
    // given
    const user = userEvent.setup();
    renderName({ name: { pt: "R".repeat(121) } });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("true");
  });

  it("shows an error in a language it doesn't show", async () => {
    // given
    const user = userEvent.setup();
    renderName({ name: { pt: "Reserva", en: "R".repeat(121) } });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
  });

  it("is a text area when it's multiline", () => {
    // when
    renderNotes();

    // then
    const notes = screen.getByLabelText<HTMLTextAreaElement>("Tasting notes");
    expect(notes.tagName).toBe("TEXTAREA");
    expect(notes.value).toBe("Frutos vermelhos.");
  });

  it("is read-only while saving", () => {
    // when
    renderName({ isSaving: true });

    // then
    expect(screen.getByLabelText("Name")).toHaveProperty("readOnly", true);
  });
});
