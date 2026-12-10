import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { recordAdds, renderWineForm, winesPath } from "./wine-form";
import { ComboboxField } from "@/platform/forms/combobox-field";
import { api, refuse } from "@/platform/testing/api";

function renderProducer(producer: string | null = null) {
  renderWineForm((form) => <ComboboxField form={form} name="producer" label="Producer" />, {
    defaults: { producer },
  });
}

describe("ComboboxField", () => {
  it("shows its value and sends what's typed", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderProducer("Quinta");

    // when
    await user.type(screen.getByLabelText("Producer"), " do Crasto");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].producer).toBe("Quinta do Crasto");
  });

  it("shows the API's refusal on it under it", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "producer", code: "cellar.producer.too_long", params: { max: 120 } }],
      }),
    );
    renderProducer("Quinta do Crasto");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
  });
});
