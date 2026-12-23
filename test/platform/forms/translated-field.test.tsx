import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm, WINES_PATH } from "./wine-form";
import { TranslatedField } from "@/platform/forms/translated-field";
import type { Language } from "@/platform/i18n/language";
import { api, refuse } from "@/platform/testing/api";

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

function shown() {
  return screen
    .getAllByRole("radio")
    .filter((choice) => choice.getAttribute("aria-checked") === "true")
    .map((choice) => choice.textContent);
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

  it("shows an error in a language the account no longer has under the field", async () => {
    // given
    const user = userEvent.setup();
    renderName({ name: { pt: "Reserva", en: "R".repeat(121) } });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
  });

  it("shows the main language first, with a PT and EN switch, and the other's text once switched", async () => {
    // given
    const user = userEvent.setup();
    renderName({ languages: ["en", "pt"], name: { pt: "Reserva", en: "Reserve" } });
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    expect(screen.getByRole("radiogroup", { name: "Language of Name" })).toBeDefined();
    expect(shown()).toEqual(["EN"]);
    expect(name.value).toBe("Reserve");

    // when
    await user.click(screen.getByRole("radio", { name: /^Português/ }));

    // then
    expect(shown()).toEqual(["PT"]);
    expect(name.value).toBe("Reserva");
  });

  it("writes what's typed in the language shown, keeping the other's", async () => {
    // given
    const user = userEvent.setup();
    renderName({ languages: ["pt", "en"], name: { pt: "Reserva" } });

    // when
    await user.click(screen.getByRole("radio", { name: /^English/ }));
    await user.type(screen.getByLabelText("Name"), "Reserve");

    // then
    expect((await save()).name).toEqual({ pt: "Reserva", en: "Reserve" });
  });

  it("marks a language that holds text", () => {
    // when
    renderName({ languages: ["pt", "en"], name: { en: "Reserve" } });

    // then
    expect(screen.getByRole("radio", { name: "Português" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "English, has text" })).toBeDefined();
  });

  it("shows a refusal in English before sending in English, its switch marked, with focus on it", async () => {
    // given
    const user = userEvent.setup();
    renderName({ languages: ["pt", "en"], name: { pt: "Reserva", en: "R".repeat(121) } });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    expect(shown()).toEqual(["EN"]);
    expect(name.value).toBe("R".repeat(121));
    expect(screen.getByRole("radio", { name: "English, has an error" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Português, has text" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(name));
  });

  it("shows the API's refusal of the English name in English, its switch marked, with focus on it", async () => {
    // given
    api.use(
      refuse("post", WINES_PATH, 422, "request.invalid", {
        errors: [{ field: "name.en", code: "listing.name.too_long", params: { max: 120 } }],
      }),
    );
    const user = userEvent.setup();
    renderName({ languages: ["pt", "en"], name: { pt: "Reserva", en: "Reserve" } });

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    expect(shown()).toEqual(["EN"]);
    expect(name.value).toBe("Reserve");
    expect(screen.getByRole("radio", { name: "English, has an error" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(name));
  });

  it("stays on the language chosen while typing, with an error in the other", async () => {
    // given
    const user = userEvent.setup();
    renderName({ languages: ["pt", "en"], name: { pt: "Reserva", en: "R".repeat(121) } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Up to 120 characters.");

    // when
    await user.click(screen.getByRole("radio", { name: /^Português/ }));
    await user.type(screen.getByLabelText("Name"), " Especial");

    // then
    expect(shown()).toEqual(["PT"]);
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Reserva Especial");
  });

  it("shows the other language's error on its switch only, not under the text shown", async () => {
    // given
    const user = userEvent.setup();
    renderName({ languages: ["pt", "en"], name: { pt: "Reserva", en: "R".repeat(121) } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Up to 120 characters.");

    // when
    await user.click(screen.getByRole("radio", { name: /^Português/ }));

    // then
    expect(screen.queryByText("Up to 120 characters.")).toBeNull();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBeNull();
    expect(screen.getByRole("radio", { name: "English, has an error" })).toBeDefined();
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
