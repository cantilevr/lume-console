import type { AddWineRequest } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { DefaultValues } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm, winesPath } from "./wine-form";
import { duplicateOffers, FormatsField, type Size } from "@/platform/forms/formats-field";
import type { LumeFormState } from "@/platform/forms/use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { api, refuse } from "@/platform/testing/api";

const sizes: Size[] = [
  { label: "375 ml", volumeMl: 375, units: 1 },
  { label: "750 ml", volumeMl: 750, units: 1 },
  { label: "Case of 6 x 750 ml", volumeMl: 750, units: 6 },
];

const text = {
  legend: "Formats and prices",
  hint: "VAT included.",
  size: "Size",
  other: "Other",
  choose: "Choose a size",
  sizeRequired: "Choose the size.",
  millilitres: "Millilitres",
  units: "Units",
  price: "Price",
  label: "Label",
  labelHint: "Optional, such as Garrafeira.",
  add: "Add a format",
  remove: "Remove this format",
  max: "Up to 3 formats.",
  priceRequired: "Enter the price.",
  priceInvalid: "Up to two decimals, such as 12,50.",
  millilitresInvalid: "Enter the millilitres.",
  unitsInvalid: "Enter 1 or more.",
};

const euros = (cents: number) => ({ cents, currency: "EUR" as const });

type Offers = DefaultValues<AddWineRequest>["offers"];

function renderFormats(
  offers: Offers = [{ volumeMl: 750, units: 1 }],
  isSaving = false,
  languages: Language[] = ["pt"],
) {
  const user = userEvent.setup();
  renderWineForm(
    (form) => (
      <>
        <FormatsField
          form={form}
          name="offers"
          sizes={sizes}
          max={3}
          languages={languages}
          text={text}
        />
        <Checking form={form} />
      </>
    ),
    {
      defaults: { offers },
      isSaving,
      checks: (wine) => duplicateOffers(wine.offers, "offers", languages),
    },
  );
  return user;
}

function Checking({ form }: { form: LumeFormState<AddWineRequest> }) {
  return <output aria-label="Checking">{String(form.methods.formState.isValidating)}</output>;
}

function settled() {
  return waitFor(() => expect(screen.getByLabelText("Checking").textContent).toBe("false"));
}

function save(user: ReturnType<typeof userEvent.setup>) {
  return user.click(screen.getByRole("button", { name: "Save" }));
}

async function pickSize(user: ReturnType<typeof userEvent.setup>, row: number, size: string) {
  await user.click(screen.getAllByRole("combobox", { name: "Size" })[row]);
  await user.click(await screen.findByRole("option", { name: size }));
}

describe("FormatsField", () => {
  it("shows each format's size, price and label, with VAT included said once and read with each price", () => {
    // given, when
    renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 6, price: euros(7000), label: { pt: "Garrafeira" } },
    ]);

    // then
    const sizesShown = screen.getAllByRole("combobox", { name: "Size" });
    expect(sizesShown.map((each) => each.textContent)).toEqual(["750 ml", "Case of 6 x 750 ml"]);
    expect(
      screen
        .getAllByRole("textbox", { name: "Price" })
        .map((each) => (each as HTMLInputElement).value),
    ).toEqual(["12.50", "70.00"]);
    expect((screen.getAllByRole("textbox", { name: "Label" })[1] as HTMLInputElement).value).toBe(
      "Garrafeira",
    );
    const vat = screen.getByText("VAT included.");
    for (const price of screen.getAllByRole("textbox", { name: "Price" })) {
      expect(price.getAttribute("aria-describedby")?.split(" ")).toContain(vat.id);
    }
  });

  it("sends the price in cents, typed with a comma or a point", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([
      { volumeMl: 750, units: 1 },
      { volumeMl: 375, units: 1 },
    ]);
    const [first, second] = screen.getAllByRole("textbox", { name: "Price" });
    await user.type(first, "12,50");
    await user.type(second, "7.5");

    // when
    await save(user);

    // then
    await waitFor(() =>
      expect(sent.map((wine) => wine.offers)).toEqual([
        [
          { volumeMl: 750, units: 1, price: euros(1250) },
          { volumeMl: 375, units: 1, price: euros(750) },
        ],
      ]),
    );
  });

  it("sends the size picked", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 750, units: 1, price: euros(7000) }]);

    // when
    await pickSize(user, 0, "Case of 6 x 750 ml");
    await save(user);

    // then
    await waitFor(() =>
      expect(sent.map((wine) => wine.offers)).toEqual([
        [{ volumeMl: 750, units: 6, price: euros(7000) }],
      ]),
    );
  });

  it("takes another size in millilitres and units under Other, starting from the size it had", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 750, units: 1, price: euros(21000) }]);

    // when
    await pickSize(user, 0, "Other");
    const millilitres = screen.getByRole("textbox", { name: "Millilitres" }) as HTMLInputElement;
    expect(millilitres.value).toBe("750");
    await user.clear(millilitres);
    await user.type(millilitres, "3000");
    await save(user);

    // then
    expect(screen.getAllByRole("combobox", { name: "Size" })[0].textContent).toBe("Other");
    await waitFor(() =>
      expect(sent.map((wine) => wine.offers)).toEqual([
        [{ volumeMl: 3000, units: 1, price: euros(21000) }],
      ]),
    );
  });

  it("opens a size that isn't a preset on Other", () => {
    // given, when
    renderFormats([{ volumeMl: 5000, units: 1, price: euros(40000) }]);

    // then
    expect(screen.getByRole("combobox", { name: "Size" }).textContent).toBe("Other");
    expect((screen.getByRole("textbox", { name: "Millilitres" }) as HTMLInputElement).value).toBe(
      "5000",
    );
    expect((screen.getByRole("textbox", { name: "Units" }) as HTMLInputElement).value).toBe("1");
  });

  it("adds a format with no size chosen, showing its placeholder, and moves focus to its size", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    const added = screen.getAllByRole("combobox", { name: "Size" })[1];
    expect(added.textContent).toBe("Choose a size");
    expect(added.getAttribute("aria-invalid")).toBeNull();
    expect(document.activeElement).toBe(added);
    expect(screen.queryByRole("textbox", { name: "Millilitres" })).toBeNull();
    expect((screen.getAllByRole("textbox", { name: "Price" })[1] as HTMLInputElement).value).toBe(
      "",
    );
  });

  it("refuses a size left without choosing one, under it", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await user.tab();

    // then
    const refusal = await screen.findByText("Choose the size.");
    const added = screen.getAllByRole("combobox", { name: "Size" })[1];
    expect(added.getAttribute("aria-invalid")).toBe("true");
    expect(added.getAttribute("aria-describedby")?.split(" ")).toContain(refusal.id);
    expect(screen.queryByText("Enter the price.")).toBeNull();
  });

  it("doesn't take opening the size's list as leaving it", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    await user.click(screen.getAllByRole("combobox", { name: "Size" })[1]);
    expect(await screen.findByRole("listbox")).toBeDefined();

    // when
    await user.keyboard("{Escape}");

    // then
    await settled();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.queryByText("Choose the size.")).toBeNull();
  });

  it("refuses a format with no size on Save, sending nothing", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.type(screen.getAllByRole("textbox", { name: "Price" })[1], "12");

    // when
    await save(user);

    // then
    expect(await screen.findByText("Choose the size.")).toBeDefined();
    const added = screen.getAllByRole("combobox", { name: "Size" })[1];
    expect(added.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(added);
    expect(sent).toEqual([]);
  });

  it("takes the size's refusal away once a size is picked, and sends it", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.type(screen.getAllByRole("textbox", { name: "Price" })[1], "12");
    await save(user);
    expect(await screen.findByText("Choose the size.")).toBeDefined();

    // when
    await pickSize(user, 1, "750 ml");

    // then
    await waitFor(() => expect(screen.queryByText("Choose the size.")).toBeNull());
    await save(user);
    await waitFor(() =>
      expect(sent.map((wine) => wine.offers)).toEqual([
        [
          { volumeMl: 375, units: 1, price: euros(900) },
          { volumeMl: 750, units: 1, price: euros(1200), label: null },
        ],
      ]),
    );
  });

  it("keeps focus on the size once one is picked on an added row", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await pickSize(user, 1, "750 ml");

    // then
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getAllByRole("combobox", { name: "Size" })[1]),
    );
  });

  it("adds a format with no size after the starting one is removed", async () => {
    // given
    const user = renderFormats([{ volumeMl: 750, units: 1 }]);
    await user.click(screen.getByRole("button", { name: "Remove this format" }));

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    expect(screen.getByRole("combobox", { name: "Size" }).textContent).toBe("Choose a size");
    expect(screen.queryByRole("textbox", { name: "Millilitres" })).toBeNull();
  });

  it("adds a format with no price and no label after one that had them is removed", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 375, units: 1, price: euros(900), label: { pt: "Garrafeira" } },
    ]);
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[1]);

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    const prices = screen.getAllByRole("textbox", { name: "Price" }) as HTMLInputElement[];
    const labels = screen.getAllByRole("textbox", { name: "Label" }) as HTMLInputElement[];
    expect(prices.map((each) => each.value)).toEqual(["12.50", ""]);
    expect(labels.map((each) => each.value)).toEqual(["", ""]);
  });

  it("starts Other without a refusal on a size refused for having none", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.tab();
    expect(await screen.findByText("Choose the size.")).toBeDefined();

    // when
    await pickSize(user, 1, "Other");
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    await settled();
    expect(screen.queryByText("Choose the size.")).toBeNull();
    expect(screen.queryByText("Enter the millilitres.")).toBeNull();
    expect(screen.queryByText("Enter 1 or more.")).toBeNull();
  });

  it("checks a refused size again once a preset is picked, so Other then opens unrefused", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.tab();
    expect(await screen.findByText("Choose the size.")).toBeDefined();
    await pickSize(user, 1, "750 ml");

    // when
    await pickSize(user, 1, "Other");

    // then
    const millilitres = screen.getByRole("textbox", { name: "Millilitres" }) as HTMLInputElement;
    expect(millilitres.value).toBe("750");
    expect(millilitres.getAttribute("aria-invalid")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Units" }).getAttribute("aria-invalid")).toBeNull();
  });

  it("starts Other empty on a format with no size", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await pickSize(user, 1, "Other");

    // then
    expect(screen.getAllByRole("combobox", { name: "Size" })[1].textContent).toBe("Other");
    expect((screen.getByRole("textbox", { name: "Millilitres" }) as HTMLInputElement).value).toBe(
      "",
    );
    expect(screen.queryByText("Choose the size.")).toBeNull();
  });

  it("doesn't count two formats with no size as alike", async () => {
    // given
    const user = renderFormats([{ volumeMl: 375, units: 1, price: euros(900) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await save(user);

    // then
    await waitFor(() => expect(screen.getAllByText("Choose the size.")).toHaveLength(2));
    expect(screen.queryByText("This format is already listed.")).toBeNull();
  });

  it("shows no error on any row when a format is added", async () => {
    // given
    const user = renderFormats([{ volumeMl: 750, units: 1 }]);

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    await settled();
    expect(screen.queryByText("Enter the price.")).toBeNull();
    expect(screen.queryByText("This format is already listed.")).toBeNull();
  });

  it("checks an added row's price once it's left", async () => {
    // given
    const user = renderFormats([{ volumeMl: 750, units: 1, price: euros(1250) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await user.click(screen.getAllByRole("textbox", { name: "Price" })[1]);
    await user.tab();

    // then
    expect(await screen.findByText("Enter the price.")).toBeDefined();
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual([null, "true"]);
  });

  it("checks every row on Save after a format is added", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 750, units: 1 }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // when
    await save(user);

    // then
    await waitFor(() => expect(screen.getAllByText("Enter the price.")).toHaveLength(2));
    expect(screen.getByText("Choose the size.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("keeps the errors a Save showed when a format is added", async () => {
    // given
    const user = renderFormats([{ volumeMl: 750, units: 1 }]);
    await save(user);
    expect(await screen.findByText("Enter the price.")).toBeDefined();

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    await settled();
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual(["true", null]);
    expect(screen.queryByText("This format is already listed.")).toBeNull();
  });

  it("shows no error on a row not left when a format is removed", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 375, units: 1 },
      { volumeMl: 750, units: 1 },
      { volumeMl: 750, units: 1, price: euros(1500) },
    ]);

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[2]);

    // then
    await settled();
    expect(screen.queryByText("Enter the price.")).toBeNull();
    expect(screen.queryByText("This format is already listed.")).toBeNull();
  });

  it("keeps a left row's error on it when an earlier format is removed", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 375, units: 1, price: euros(900) },
      { volumeMl: 750, units: 1 },
      { volumeMl: 750, units: 6 },
    ]);
    await user.click(screen.getAllByRole("textbox", { name: "Price" })[1]);
    await user.tab();
    expect(await screen.findByText("Enter the price.")).toBeDefined();

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[0]);

    // then
    await settled();
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual(["true", null]);
  });

  it("shows no error on the added row while a format listed twice is refused", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 1, price: euros(1300) },
    ]);
    await save(user);
    expect(await screen.findByText("This format is already listed.")).toBeDefined();

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));

    // then
    await settled();
    expect(screen.queryByText("Enter the price.")).toBeNull();
    expect(screen.getAllByText("This format is already listed.")).toHaveLength(1);
    const labels = screen.getAllByRole("textbox", { name: "Label" });
    expect(labels.map((each) => each.getAttribute("aria-invalid"))).toEqual([null, "true", null]);
  });

  it("shows no error on a row not left when a format is removed while one listed twice is refused", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 375, units: 1 },
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 6, price: euros(7000) },
      { volumeMl: 750, units: 6, price: euros(7200) },
    ]);
    await user.click(screen.getAllByRole("textbox", { name: "Label" })[3]);
    await user.tab();
    expect(await screen.findByText("This format is already listed.")).toBeDefined();

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[1]);

    // then
    await settled();
    expect(screen.queryByText("Enter the price.")).toBeNull();
    expect(screen.getAllByText("This format is already listed.")).toHaveLength(1);
  });

  it("refuses an added format alike the first once its label is left, until they're told apart", async () => {
    // given
    const user = renderFormats([{ volumeMl: 750, units: 1, price: euros(1250) }]);
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await pickSize(user, 1, "750 ml");

    // when
    await user.click(screen.getAllByRole("textbox", { name: "Label" })[1]);
    await user.tab();

    // then
    expect(await screen.findByText("This format is already listed.")).toBeDefined();
    await user.type(screen.getAllByRole("textbox", { name: "Label" })[1], "Garrafeira");
    await waitFor(() => expect(screen.queryByText("This format is already listed.")).toBeNull());
  });

  it("removes a format, moving focus to Add a format", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([
      { volumeMl: 375, units: 1, price: euros(900) },
      { volumeMl: 750, units: 1, price: euros(1500) },
    ]);

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[0]);

    // then
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add a format" }));
    await save(user);
    await waitFor(() =>
      expect(sent.map((wine) => wine.offers)).toEqual([
        [{ volumeMl: 750, units: 1, price: euros(1500) }],
      ]),
    );
  });

  it("disables Add a format at its limit, saying so", () => {
    // given, when
    renderFormats([
      { volumeMl: 375, units: 1 },
      { volumeMl: 750, units: 1 },
      { volumeMl: 750, units: 6 },
    ]);

    // then
    const add = screen.getByRole("button", { name: "Add a format" }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    expect(screen.getByText("Up to 3 formats.")).toBeDefined();
  });

  it.each([
    ["no price", "", "Enter the price."],
    ["a price with three decimals", "12,505", "Up to two decimals, such as 12,50."],
    ["a price of zero", "0", "Enter a price above zero."],
  ])("refuses %s before sending", async (_, typed, sentence) => {
    // given
    const sent = recordAdds();
    const user = renderFormats([{ volumeMl: 750, units: 1 }]);
    if (typed) await user.type(screen.getByRole("textbox", { name: "Price" }), typed);

    // when
    await save(user);

    // then
    expect(await screen.findByText(sentence)).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Price" }).getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(sent).toEqual([]);
  });

  it("refuses a format listed twice on the second one's label, before sending", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 1, price: euros(1300) },
    ]);

    // when
    await save(user);

    // then
    expect(await screen.findByText("This format is already listed.")).toBeDefined();
    const [first, second] = screen.getAllByRole("textbox", { name: "Label" });
    expect(first.getAttribute("aria-invalid")).toBeNull();
    expect(second.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(second);
    expect(sent).toEqual([]);
  });

  it("takes the refusal of a format listed twice away once they're told apart", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 1, price: euros(1300) },
    ]);
    await save(user);
    expect(await screen.findByText("This format is already listed.")).toBeDefined();

    // when
    await pickSize(user, 1, "Case of 6 x 750 ml");

    // then
    await waitFor(() => expect(screen.queryByText("This format is already listed.")).toBeNull());
  });

  it("counts two labels apart only in case and accents as alike, as the API does", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250), label: { pt: "Garrafeira" } },
      { volumeMl: 750, units: 1, price: euros(1300), label: { pt: "garrafeirá" } },
    ]);

    // when
    await save(user);

    // then
    expect(await screen.findByText("This format is already listed.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("counts two labels apart only in a language the account no longer has as alike, as the API does", async () => {
    // given
    const sent = recordAdds();
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250), label: { pt: "Garrafeira", en: "Reserve" } },
      { volumeMl: 750, units: 1, price: euros(1300), label: { pt: "Garrafeira", en: "Cellar" } },
    ]);

    // when
    await save(user);

    // then
    expect(await screen.findByText("This format is already listed.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("keeps focus on Add a format when a format is removed at the limit", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 375, units: 1 },
      { volumeMl: 750, units: 1 },
      { volumeMl: 750, units: 6 },
    ]);

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[2]);

    // then
    const add = screen.getByRole("button", { name: "Add a format" }) as HTMLButtonElement;
    expect(add.disabled).toBe(false);
    expect(document.activeElement).toBe(add);
  });

  it("shows the API's refusal of the third format's price under it, and moves focus there", async () => {
    // given
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "offers[2].price", code: "listing.offer.price_invalid", params: {} }],
      }),
    );
    const user = renderFormats([
      { volumeMl: 375, units: 1, price: euros(900) },
      { volumeMl: 750, units: 1, price: euros(1500) },
      { volumeMl: 750, units: 6, price: euros(8000) },
    ]);

    // when
    await save(user);

    // then
    expect(await screen.findByText("Enter a price above zero.")).toBeDefined();
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual([null, null, "true"]);
    expect(document.activeElement).toBe(prices[2]);
  });

  it("shows the API's refusal on a row not left after a format is removed", async () => {
    // given
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "offers[1].price", code: "listing.offer.price_invalid", params: {} }],
      }),
    );
    const user = renderFormats([
      { volumeMl: 375, units: 1, price: euros(900) },
      { volumeMl: 750, units: 1, price: euros(1500) },
      { volumeMl: 750, units: 6, price: euros(8000) },
    ]);
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[0]);
    await settled();

    // when
    await save(user);

    // then
    expect(await screen.findByText("Enter a price above zero.")).toBeDefined();
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual([null, "true"]);
  });

  it("keeps the API's refusal of a row's price through adds, removes and leaving it", async () => {
    // given
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "offers[1].price", code: "listing.offer.price_invalid", params: {} }],
      }),
    );
    const user = renderFormats([
      { volumeMl: 375, units: 1, price: euros(900) },
      { volumeMl: 750, units: 1, price: euros(1500) },
    ]);
    await save(user);
    expect(await screen.findByText("Enter a price above zero.")).toBeDefined();

    // when
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await settled();
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[0]);
    await settled();
    await user.click(screen.getAllByRole("textbox", { name: "Price" })[0]);
    await user.tab();
    await settled();

    // then
    const prices = screen.getAllByRole("textbox", { name: "Price" });
    expect(prices.map((each) => each.getAttribute("aria-invalid"))).toEqual(["true", null]);
    expect(screen.getByText("Enter a price above zero.")).toBeDefined();
  });

  it("takes the API's refusal of a format's label in one language away once the label changes", async () => {
    // given
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [
          { field: "offers[0].label.pt", code: "listing.label.too_long", params: { max: 80 } },
        ],
      }),
    );
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250), label: { pt: "Garrafeira" } },
    ]);
    await save(user);
    expect(await screen.findByText("Up to 80 characters.")).toBeDefined();

    // when
    await user.type(screen.getByRole("textbox", { name: "Label" }), "s");

    // then
    await waitFor(() => expect(screen.queryByText("Up to 80 characters.")).toBeNull());
    expect(screen.getByRole("textbox", { name: "Label" }).getAttribute("aria-invalid")).toBeNull();
  });

  it("takes the refusal of a format listed twice away once the first of them is removed", async () => {
    // given
    const user = renderFormats([
      { volumeMl: 750, units: 1, price: euros(1250) },
      { volumeMl: 750, units: 1, price: euros(1300) },
    ]);
    await save(user);
    expect(await screen.findByText("This format is already listed.")).toBeDefined();

    // when
    await user.click(screen.getAllByRole("button", { name: "Remove this format" })[0]);

    // then
    await waitFor(() => expect(screen.queryByText("This format is already listed.")).toBeNull());
    expect(screen.getByRole("textbox", { name: "Label" }).getAttribute("aria-invalid")).toBeNull();
  });

  it("switches a format's label between the account's two languages", async () => {
    // given
    const user = renderFormats(
      [{ volumeMl: 750, units: 1, label: { pt: "Garrafeira", en: "Private cellar" } }],
      false,
      ["pt", "en"],
    );
    const label = screen.getByRole<HTMLInputElement>("textbox", { name: "Label" });
    expect(label.value).toBe("Garrafeira");

    // when
    await user.click(screen.getByRole("radio", { name: "English, has text" }));

    // then
    expect(screen.getByRole("radiogroup", { name: "Language of Label" })).toBeDefined();
    expect(label.value).toBe("Private cellar");
  });

  it("holds Add and Remove while saving", () => {
    // given, when
    renderFormats([{ volumeMl: 750, units: 1, price: euros(1250) }], true);

    // then
    const buttons = [
      screen.getByRole("button", { name: "Add a format" }),
      screen.getByRole("button", { name: "Remove this format" }),
    ] as HTMLButtonElement[];
    expect(buttons.map((each) => each.disabled)).toEqual([true, true]);
    expect(
      within(screen.getByRole("group", { name: "Formats and prices" }))
        .getByRole("textbox", { name: "Price" })
        .hasAttribute("readonly"),
    ).toBe(true);
  });
});
