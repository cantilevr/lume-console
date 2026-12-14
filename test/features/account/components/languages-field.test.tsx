import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { LanguagesChange } from "@/features/account/api/use-change-languages";
import { LanguagesField } from "@/features/account/components/languages-field";
import { LumeForm } from "@/platform/forms/lume-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import type { Language } from "@/platform/i18n/language";

type Props = {
  languages: Language[];
  run?: (values: LanguagesChange) => Promise<unknown>;
};

function LanguagesForm({ languages, run = async () => undefined }: Props) {
  const form = useLumeForm({
    schema: schemas.ChangeLanguagesBody,
    defaults: { languages, version: 1 },
    action: { run, pending: false },
  });
  return (
    <LumeForm form={form}>
      <LanguagesField form={form} />
      <button type="submit">Save</button>
    </LumeForm>
  );
}

describe("LanguagesField", () => {
  it("keeps the one language ticked, with no main language to choose", () => {
    // when
    render(<LanguagesForm languages={["pt"]} />);

    // then
    const portuguese = screen.getByRole("checkbox", { name: "Português", checked: true });
    expect(portuguese.hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("checkbox", { name: "English", checked: false })).toBeDefined();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("makes the first language the main one when a second is ticked", async () => {
    // given
    const user = userEvent.setup();
    const run = vi.fn(async () => undefined);
    render(<LanguagesForm languages={["pt"]} run={run} />);

    // when
    await user.click(screen.getByRole("checkbox", { name: "English" }));

    // then
    expect(
      screen.getByRole("radiogroup", {
        description:
          "Shown when a text isn't in the buyer's language, and the one buyers' carts are sent in.",
      }),
    ).toBeDefined();
    expect(screen.getByRole("radio", { name: "Português", checked: true })).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(run).toHaveBeenCalledExactlyOnceWith({ languages: ["pt", "en"], version: 1 });
  });

  it("puts the language chosen as the main one first", async () => {
    // given
    const user = userEvent.setup();
    const run = vi.fn(async () => undefined);
    render(<LanguagesForm languages={["pt", "en"]} run={run} />);

    // when
    await user.click(screen.getByRole("radio", { name: "English" }));

    // then
    expect(screen.getByRole("radio", { name: "English", checked: true })).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(run).toHaveBeenCalledExactlyOnceWith({ languages: ["en", "pt"], version: 1 });
  });

  it("keeps the language left ticked once the other is unticked, with no main language", async () => {
    // given
    const user = userEvent.setup();
    render(<LanguagesForm languages={["pt", "en"]} />);

    // when
    await user.click(screen.getByRole("checkbox", { name: "Português" }));

    // then
    const english = screen.getByRole("checkbox", { name: "English", checked: true });
    expect(english.hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("can't be changed while saving", async () => {
    // given
    const user = userEvent.setup();
    let release = () => {};
    const run = () => new Promise<void>((resolve) => (release = resolve));
    render(<LanguagesForm languages={["pt", "en"]} run={run} />);

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(screen.getByRole("checkbox", { name: "Português" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("radio", { name: "English" }).hasAttribute("disabled")).toBe(true);
    release();
  });
});
