import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { recordAdds, renderWineForm, Suggesting, WINES_PATH } from "./wine-form";
import { ComboboxField } from "@/platform/forms/combobox-field";
import { api, refuse } from "@/platform/testing/api";

const quintas = ["Quinta do Crasto", "Quinta do Vallado"];

function renderProducer(producer: string | null = null, onTyped = vi.fn()) {
  renderWineForm(
    (form) => (
      <Suggesting values={quintas} onTyped={onTyped}>
        {(suggesting) => (
          <ComboboxField form={form} name="producer" label="Producer" {...suggesting} />
        )}
      </Suggesting>
    ),
    { defaults: { producer } },
  );
}

describe("ComboboxField", () => {
  it("shows its value and sends what's typed", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderProducer("Quinta");

    // when
    await user.type(screen.getByRole("combobox", { name: "Producer" }), " do Crasto");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].producer).toBe("Quinta do Crasto");
  });

  it("sends a suggestion picked exactly as it's spelt", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordAdds();
    renderProducer();

    // when
    await user.type(screen.getByRole("combobox", { name: "Producer" }), "quinta do v");
    await user.click(await screen.findByRole("option", { name: "Quinta do Vallado" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].producer).toBe("Quinta do Vallado");
  });

  it("says what's typed as it's typed, and nothing once a suggestion is picked or it's left", async () => {
    // given
    const user = userEvent.setup();
    const onTyped = vi.fn();
    renderProducer(null, onTyped);
    const input = screen.getByRole("combobox", { name: "Producer" });

    // when
    await user.type(input, "Qu");
    await user.keyboard("{Enter}");
    const picked = onTyped.mock.calls.map(([typed]) => typed);
    await user.type(input, "!");
    await user.tab();

    // then
    expect(picked).toEqual(["Q", "Qu", ""]);
    expect(onTyped.mock.calls.slice(3).map(([typed]) => typed)).toEqual(["Quinta do Crasto!", ""]);
  });

  it("shows the API's refusal on it under it", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", WINES_PATH, 422, "request.invalid", {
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
