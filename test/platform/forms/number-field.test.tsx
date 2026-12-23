import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm, WINES_PATH } from "./wine-form";
import { NumberField } from "@/platform/forms/number-field";
import { changeLanguage } from "@/platform/i18n/language";
import { api, refuse } from "@/platform/testing/api";

function renderAlcohol(alcohol: number | null = null, isSaving = false) {
  renderWineForm(
    (form) => (
      <NumberField
        form={form}
        name="alcohol"
        label="Alcohol"
        decimals={1}
        suffix="%"
        invalidText="Up to one decimal, such as 13,5."
      />
    ),
    { defaults: { alcohol }, isSaving },
  );
}

describe("NumberField", () => {
  it("shows its value with the decimal point in English, and its suffix", () => {
    // when
    renderAlcohol(135);

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").value).toBe("13.5");
    expect(screen.getByText("%")).toBeDefined();
  });

  it("shows its value with the decimal comma in Portuguese", async () => {
    // given
    await changeLanguage("pt");

    // when
    renderAlcohol(135);

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").value).toBe("13,5");
  });

  it.each(["13,5", "13.5"])("sends %s in tenths", async (typed) => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderAlcohol();

    // when
    await user.type(screen.getByLabelText("Alcohol"), typed);
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].alcohol).toBe(135);
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").value).toBe(typed);
  });

  it("sends null once emptied", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderAlcohol(135);

    // when
    await user.clear(screen.getByLabelText("Alcohol"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].alcohol).toBeNull();
  });

  it.each(["13,55", "treze", "1.2.3"])(
    "refuses %s before sending, with its own sentence",
    async (typed) => {
      // given
      const user = userEvent.setup();
      const sent = recordAdds();
      renderAlcohol();

      // when
      await user.type(screen.getByLabelText("Alcohol"), typed);
      await user.click(screen.getByRole("button", { name: "Save" }));

      // then
      expect(await screen.findByText("Up to one decimal, such as 13,5.")).toBeDefined();
      expect(screen.getByLabelText("Alcohol").getAttribute("aria-invalid")).toBe("true");
      expect(sent).toEqual([]);
    },
  );

  it("refuses a number the schema refuses, with the code's sentence, once converted", async () => {
    // given
    const user = userEvent.setup();
    renderAlcohol();

    // when
    await user.type(screen.getByLabelText("Alcohol"), "25,5");
    await user.tab();

    // then
    expect(await screen.findByText("Enter a percentage from 0 to 25.")).toBeDefined();
  });

  it("drops its error once fixed", async () => {
    // given
    const user = userEvent.setup();
    renderAlcohol();
    await user.type(screen.getByLabelText("Alcohol"), "13,55");
    await user.tab();
    await screen.findByText("Up to one decimal, such as 13,5.");

    // when
    await user.type(screen.getByLabelText("Alcohol"), "{Backspace}");

    // then
    await waitFor(() => expect(screen.queryByText("Up to one decimal, such as 13,5.")).toBeNull());
  });

  it("shows the API's refusal on alcohol under it", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", WINES_PATH, 422, "request.invalid", {
        errors: [{ field: "alcohol", code: "cellar.alcohol.invalid", params: {} }],
      }),
    );
    renderAlcohol();

    // when
    await user.type(screen.getByLabelText("Alcohol"), "13,5");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Enter a percentage from 0 to 25.")).toBeDefined();
    expect(screen.getByLabelText("Alcohol").getAttribute("aria-invalid")).toBe("true");
  });

  it("shows the value it opened with, in the language in effect, on Discard", async () => {
    // given
    const user = userEvent.setup();
    await changeLanguage("pt");
    renderAlcohol(135);
    await user.clear(screen.getByLabelText("Alcohol"));
    await user.type(screen.getByLabelText("Alcohol"), "12.5");

    // when
    await user.click(screen.getByRole("button", { name: "Discard" }));

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").value).toBe("13,5");
  });

  it("is described by its suffix", () => {
    // when
    renderAlcohol(135);

    // then
    const described = screen.getByLabelText("Alcohol").getAttribute("aria-describedby") ?? "";
    expect(described.split(" ")).toContain(screen.getByText("%").id);
  });

  it("is read-only while saving", () => {
    // when
    renderAlcohol(135, true);

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Alcohol").readOnly).toBe(true);
  });
});

describe("NumberField inside a list", () => {
  function renderUnits() {
    renderWineForm(
      (form) => (
        <NumberField
          form={form}
          name="offers.0.units"
          label="Units"
          decimals={0}
          prefix="x"
          invalidText="Enter a number."
          requiredText="Enter 1 or more."
        />
      ),
      {
        defaults: {
          offers: [{ volumeMl: 750, units: 6, price: { cents: 1250, currency: "EUR" } }],
        },
      },
    );
  }

  it("shows its prefix before the input, describing it", () => {
    // when
    renderUnits();

    // then
    const units = screen.getByLabelText("Units");
    const prefix = screen.getByText("x");
    expect(units.getAttribute("aria-describedby")?.split(" ")).toContain(prefix.id);
  });

  it("says what's required when emptied and refused", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderUnits();

    // when
    await user.clear(screen.getByLabelText("Units"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Enter 1 or more.")).toBeDefined();
    expect(sent).toEqual([]);
  });
});
