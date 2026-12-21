import type { AddWineRequest } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount, aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import type { Language } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function anOwnerWithCellar(languages: Language[]) {
  const owner = anOwner({ products: ["cellar"], languages });
  const [account] = owner.accounts;
  return { owner, account };
}

function recordAdds(accountId: string) {
  const sent: AddWineRequest[] = [];
  api.use(
    http.post(`${apiUrl}/accounts/${accountId}/cellar/wines`, async ({ request }) => {
      const wine = (await request.json()) as AddWineRequest;
      sent.push(wine);
      return HttpResponse.json(
        aWine({ producer: wine.producer ?? null, name: wine.name ?? null, vintage: wine.vintage }),
      );
    }),
  );
  return sent;
}

async function openAddWine(languages: Language[] = ["pt"]) {
  const { owner, account } = anOwnerWithCellar(languages);
  const user = userEvent.setup();
  const { router } = renderRoute(`/accounts/${account.id}/cellar/wines/new`, { as: owner });
  expect(await screen.findByRole("heading", { level: 1, name: "Add a wine" })).toBeDefined();
  return { user, router, account };
}

describe("Add a wine", () => {
  it("shows the wine's form under its title", async () => {
    // when
    await openAddWine();

    // then
    expect(screen.getByLabelText("Producer")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Add a wine · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("adds the wine as a draft, sending the whole form with its formats, and lands on its page, read from the answer without loading it again, in Add a wine's place in the history", async () => {
    // given
    const { user, router, account } = await openAddWine();
    const sent = recordAdds(account.id);
    await user.type(screen.getByLabelText("Producer"), "Quinta do Crasto");
    await user.type(screen.getByLabelText("Name"), "Reserva ");
    await user.type(screen.getByLabelText("Region"), "Douro");
    await user.type(screen.getByLabelText("Grapes"), "Touriga Nacional{Enter}Tinta Roriz{Enter}");
    await user.type(screen.getByLabelText("Vintage"), "2020");
    await user.type(screen.getByLabelText("Alcohol"), "13,5");
    await user.type(screen.getByLabelText("Tasting notes"), "Ripe plum.");
    await user.type(screen.getByLabelText("Price"), "12,50");
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.click(screen.getAllByRole("combobox", { name: "Size" })[1]);
    await user.click(await screen.findByRole("option", { name: "Case of 6 x 750 ml" }));
    await user.type(screen.getAllByLabelText("Price")[1], "70");
    await user.type(screen.getAllByLabelText("Label")[1], "Garrafeira");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2020" }),
    ).toBeDefined();
    expect(sent).toEqual([
      {
        producer: "Quinta do Crasto",
        name: { pt: "Reserva" },
        region: "Douro",
        grapes: ["Touriga Nacional", "Tinta Roriz"],
        vintage: 2020,
        alcohol: 135,
        notes: { pt: "Ripe plum." },
        offers: [
          { volumeMl: 750, units: 1, price: { cents: 1250, currency: "EUR" } },
          {
            volumeMl: 750,
            units: 6,
            price: { cents: 7000, currency: "EUR" },
            label: { pt: "Garrafeira" },
          },
        ],
      },
    ]);
    expect(router.state.location.pathname).toMatch(
      new RegExp(`^/accounts/${account.id}/cellar/wines/[0-9a-f-]{36}$`),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(router.history.length).toBe(1);
  });

  it("opens the saved wine with Saved beside the photo's hint", async () => {
    // given
    const { user, account } = await openAddWine();
    recordAdds(account.id);
    await user.type(screen.getByLabelText("Producer"), "Quinta do Crasto");
    await user.type(screen.getByLabelText("Price"), "12,50");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    const photo = await screen.findByRole("group", { name: "Photo" });
    await waitFor(() => expect(within(photo).getByRole("status").textContent).toBe("Saved"));
  });

  it("sends what's left empty as empty", async () => {
    // given
    const { user, account } = await openAddWine();
    const sent = recordAdds(account.id);
    await user.type(screen.getByLabelText("Producer"), "Niepoort");
    await user.click(screen.getByRole("button", { name: "Remove this format" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Niepoort" })).toBeDefined();
    expect(sent).toEqual([
      {
        producer: "Niepoort",
        name: null,
        region: null,
        grapes: [],
        vintage: null,
        alcohol: null,
        notes: null,
        offers: [],
      },
    ]);
  });

  it("refuses alcohol with more than one decimal before sending it", async () => {
    // given
    const { user, account } = await openAddWine();
    const sent = recordAdds(account.id);
    await user.type(screen.getByLabelText("Alcohol"), "13,55");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to one decimal, such as 13,5.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("refuses a format listed twice before sending it", async () => {
    // given
    const { user, account } = await openAddWine();
    const sent = recordAdds(account.id);
    await user.type(screen.getByLabelText("Price"), "12,50");
    await user.click(screen.getByRole("button", { name: "Add a format" }));
    await user.click(screen.getAllByRole("combobox", { name: "Size" })[1]);
    await user.click(await screen.findByRole("option", { name: "750 ml" }));
    await user.type(screen.getAllByLabelText("Price")[1], "13");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("This format is already listed.")).toBeDefined();
    expect(screen.getAllByLabelText("Label")[1].getAttribute("aria-invalid")).toBe("true");
    expect(sent).toEqual([]);
  });

  it("shows the API's refusal of the vintage under it", async () => {
    // given
    const { user, account } = await openAddWine();
    api.use(
      refuse("post", `/accounts/${account.id}/cellar/wines`, 422, "request.invalid", {
        errors: [{ field: "vintage", code: "cellar.vintage.invalid", params: {} }],
      }),
    );
    await user.type(screen.getByLabelText("Vintage"), "2099");
    await user.click(screen.getByRole("button", { name: "Remove this format" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Enter a year from 1800 to next year.")).toBeDefined();
    expect(screen.getByLabelText("Vintage").getAttribute("aria-invalid")).toBe("true");
  });

  it("says you already have the wine, links to it, and keeps what was typed", async () => {
    // given
    const { user, router, account } = await openAddWine();
    const other = aWine();
    api.use(
      refuse("post", `/accounts/${account.id}/cellar/wines`, 409, "cellar.wine.duplicate", {
        params: { wine: other.id },
      }),
    );
    await user.type(screen.getByLabelText("Producer"), "Quinta do Crasto");
    await user.click(screen.getByRole("button", { name: "Remove this format" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("You already have this wine.")).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Producer").value).toBe("Quinta do Crasto");
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}/cellar/wines/new`);
    expect(screen.getByRole("link", { name: "Open it" }).getAttribute("href")).toBe(
      `/accounts/${account.id}/cellar/wines/${other.id}`,
    );
  });

  it("drops a language removed while the form was open, and says why under the field it was on", async () => {
    // given
    const { user, account } = await openAddWine(["pt", "en"]);
    const switchOfName = screen.getByRole("radiogroup", { name: "Language of Name" });
    await user.click(within(switchOfName).getByRole("radio", { name: "English" }));
    await user.type(screen.getByLabelText("Name"), "Reserve");
    await user.click(screen.getByRole("button", { name: "Remove this format" }));
    api.use(
      refuse("post", `/accounts/${account.id}/cellar/wines`, 422, "request.invalid", {
        errors: [{ field: "name.en", code: "listing.language.unused", params: { language: "en" } }],
      }),
      answer("get", `/accounts/${account.id}`, { ...account, languages: ["pt"] }),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("This account no longer writes in English.")).toBeDefined();
    expect(screen.queryByRole("radiogroup", { name: "Language of Name" })).toBeNull();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("");
  });

  it("goes back to Wines on Cancel, asking first when something was typed", async () => {
    // given
    const { user, account } = await openAddWine();
    api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([])));
    await user.type(screen.getByLabelText("Producer"), "Niepoort");

    // when
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    const question = await screen.findByRole("alertdialog", { name: "Discard your changes?" });
    await user.click(within(question).getByRole("button", { name: "Discard" }));

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Wines" })).toBeDefined();
  });

  it("says No access without cellar:wines:add", async () => {
    // given
    const account = anAccount({
      products: ["cellar"],
      permissions: ["account:accounts:view", "cellar:wines:list"],
    });

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/new`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("heading", { name: "No access" })).toBeDefined();
    expect(screen.queryByLabelText("Producer")).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const [account] = anOwner({ products: ["cellar"] }).accounts;

    // when
    renderRoute(`/accounts/${account.id}/cellar/wines/new`, {
      as: aPerson({ me: aMe({ language: "pt" }), accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Adicionar vinho" })).toBeDefined();
    expect(screen.getByLabelText("Castas")).toBeDefined();
    expect(screen.getByRole("link", { name: "Cancelar" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Adicionar vinho · Casa Ferreira · lume"));
  });
});
