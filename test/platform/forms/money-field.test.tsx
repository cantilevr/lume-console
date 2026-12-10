import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm } from "./wine-form";
import { MoneyField } from "@/platform/forms/money-field";
import { changeLanguage } from "@/platform/i18n/language";

function renderPrice(cents?: number) {
  renderWineForm(
    (form) => (
      <MoneyField
        form={form}
        name="offers.0.price"
        label="Price"
        requiredText="Enter the price."
        invalidText="Up to two decimals, such as 12,50."
      />
    ),
    {
      defaults: {
        offers: [
          {
            volumeMl: 750,
            units: 1,
            price: cents === undefined ? undefined : { cents, currency: "EUR" },
          },
        ],
      },
    },
  );
}

describe("MoneyField", () => {
  it("shows the price in euros, with both decimals and the language's comma, and €", async () => {
    // given
    await changeLanguage("pt");

    // when
    renderPrice(1250);

    // then
    expect(screen.getByLabelText<HTMLInputElement>("Price").value).toBe("12,50");
    expect(screen.getByText("€")).toBeDefined();
  });

  it("sends what's typed as money, in cents", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderPrice();

    // when
    await user.type(screen.getByLabelText("Price"), "9,9");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].offers[0].price).toEqual({ cents: 990, currency: "EUR" });
    expect(screen.getByLabelText<HTMLInputElement>("Price").value).toBe("9,9");
  });

  it("says the price is required once emptied", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderPrice(1250);

    // when
    await user.clear(screen.getByLabelText("Price"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Enter the price.")).toBeDefined();
    expect(sent).toEqual([]);
  });
});
