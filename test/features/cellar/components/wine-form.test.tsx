import { act, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { anOwner } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { SUGGEST_AFTER_MS, suggestionsQuery } from "@/features/cellar/api/use-suggestions";
import { accountQuery } from "@/platform/access/account-query";
import { answer, api, API_URL } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const owner = anOwner({ products: ["cellar"] });
const [account] = owner.accounts;

async function openWineForm() {
  const rendered = renderRoute(`/accounts/${account.id}/cellar/wines/new`, { as: owner });
  await screen.findByRole("heading", { level: 1, name: "Add a wine" });
  return { form: within(screen.getByRole("main")), ...rendered };
}

const values: Record<string, string[]> = {
  producer: ["Quinta do Crasto", "Quinta do Vallado"],
  region: ["Douro", "Dão"],
  grape: ["Touriga Nacional", "Touriga Franca"],
};

function suggestTheAccountsValues() {
  const asked: string[] = [];
  api.use(
    http.get(`${API_URL}/accounts/${account.id}/cellar/suggestions`, ({ request }) => {
      const query = new URL(request.url).searchParams;
      asked.push(query.toString());
      const prefix = query.get("prefix")?.toLocaleLowerCase() ?? "";
      const field = query.get("field") ?? "";
      return HttpResponse.json({
        values: values[field].filter((value) => value.toLocaleLowerCase().startsWith(prefix)),
      });
    }),
  );

  return asked;
}

async function suggested() {
  const options = await screen.findAllByRole("option");
  return options.map((option) => option.textContent);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("WineForm", () => {
  it("shows every field empty, with its hints, alcohol in percent, and one 750 ml format without a price", async () => {
    // when
    const { form } = await openWineForm();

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

  it("shows the name and notes in the account's main language first, with a switch, and formats with none", async () => {
    // given
    const bilingual = anOwner({ products: ["cellar"], languages: ["en", "pt"] });
    renderRoute(`/accounts/${bilingual.accounts[0].id}/cellar/wines/new`, { as: bilingual });
    await screen.findByRole("heading", { level: 1, name: "Add a wine" });

    // then
    for (const field of ["Name", "Tasting notes"]) {
      const languages = screen.getByRole("radiogroup", { name: `Language of ${field}` });
      const shown = within(languages).getByRole("radio", { checked: true });
      expect(shown.textContent).toBe("EN");
    }
    expect(screen.getAllByRole("radiogroup", { name: /^Language of/ })).toHaveLength(2);
  });

  it("shows plain translated fields, with no switch, when the account has one language", async () => {
    // when
    await openWineForm();

    // then
    expect(screen.queryByRole("radiogroup", { name: /^Language of/ })).toBeNull();
  });

  it("offers the sizes a wine is sold in, and up to 20 formats", async () => {
    // given
    const user = userEvent.setup();
    const { form } = await openWineForm();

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
    const { form } = await openWineForm();
    const grapes = Array.from({ length: 10 }, (_, index) => `Grape ${index + 1}`);

    // when
    await user.type(form.getByLabelText("Grapes"), grapes.map((grape) => `${grape},`).join(""));

    // then
    expect(form.getByText("Up to 10 grapes.")).toBeDefined();
    expect(form.getByLabelText("Grapes").getAttribute("aria-disabled")).toBe("true");
  });

  it("suggests the account's producers, regions and grapes as they're typed, and takes one not suggested", async () => {
    // given
    const user = userEvent.setup();
    const asked = suggestTheAccountsValues();
    const sent: unknown[] = [];
    api.use(
      http.post(`${API_URL}/accounts/${account.id}/cellar/wines`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(aWine());
      }),
    );
    const { form } = await openWineForm();

    // when
    await user.type(form.getByRole("combobox", { name: "Producer" }), "quinta");
    const producers = await suggested();
    await user.keyboard("{ArrowDown}{Enter}");
    await user.type(form.getByRole("combobox", { name: "Region" }), "Dou");
    const regions = await suggested();
    await user.keyboard("{Escape}");
    await user.type(form.getByRole("combobox", { name: "Region" }), "ro Superior");
    await user.type(form.getByRole("combobox", { name: "Grapes" }), "touriga");
    const grapes = await suggested();
    await user.keyboard("{Enter}");
    await user.type(form.getByLabelText("Price"), "12");
    await user.click(form.getByRole("button", { name: "Save" }));

    // then
    expect(producers).toEqual(values.producer);
    expect(regions).toEqual(["Douro"]);
    expect(grapes).toEqual(values.grape);
    expect(asked).toEqual(
      expect.arrayContaining([
        "field=producer&prefix=quinta",
        "field=region&prefix=Dou",
        "field=grape&prefix=touriga",
      ]),
    );
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      producer: "Quinta do Vallado",
      region: "Douro Superior",
      grapes: ["Touriga Nacional"],
    });
  });

  it("shows the same suggestions in a wine's own form", async () => {
    // given
    const user = userEvent.setup();
    suggestTheAccountsValues();
    const wine = aWine({ producer: "Niepoort" });
    const path = `/accounts/${account.id}/cellar/wines/${wine.id}`;
    api.use(answer("get", path, wine));
    renderRoute(path, { as: owner });
    const producer = await screen.findByRole("combobox", { name: "Producer" });

    // when
    await user.clear(producer);
    await user.type(producer, "Quinta do");

    // then
    expect(await suggested()).toEqual(values.producer);
  });

  it("offers no suggestions once the account no longer lets you list its wines", async () => {
    // given
    suggestTheAccountsValues();
    const { form, queryClient } = await openWineForm();
    const permissions = account.permissions.filter((each) => each !== "cellar:wines:list");
    api.use(answer("get", `/accounts/${account.id}`, { ...account, permissions }));
    await queryClient.refetchQueries({ queryKey: accountQuery(account.id).queryKey });

    // when
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const producer = form.getByRole("combobox", { name: "Producer" });
    await user.type(producer, "Quinta");
    await act(() => vi.advanceTimersByTimeAsync(SUGGEST_AFTER_MS));

    // then
    const quinta = suggestionsQuery(account.id, "producer", "Quinta").queryKey;
    expect(queryClient.getQueryCache().find({ queryKey: quinta })).toBeUndefined();
    expect(screen.queryByRole("listbox")).toBeNull();
    expect((producer as HTMLInputElement).value).toBe("Quinta");
  });
});
