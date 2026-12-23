import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

async function filtersOf(person: Person, search = "") {
  const [account] = person.accounts;
  api.use(
    answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([aWine()])),
    answer("get", `/accounts/${account.id}/cellar/suggestions`, { values: [] }),
  );

  renderRoute(`/accounts/${account.id}/cellar/wines${search}`, { as: person });
  return within(await screen.findByRole("main"));
}

async function statusFilterOf(person: Person) {
  return (await filtersOf(person)).findByRole("radiogroup");
}

describe("WineFilters", () => {
  it("offers the status as All, Drafts and Published", async () => {
    // when
    const status = await statusFilterOf(anOwner({ products: ["cellar"] }));

    // then
    expect(status.getAttribute("aria-label")).toBe("Status");
    const choices = within(status)
      .getAllByRole("radio")
      .map((choice) => choice.textContent);
    expect(choices).toEqual(["All", "Drafts", "Published"]);
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });

    // when
    const status = await statusFilterOf({ ...owner, me: aMe({ language: "pt" }) });

    // then
    expect(status.getAttribute("aria-label")).toBe("Estado");
    const choices = within(status)
      .getAllByRole("radio")
      .map((choice) => choice.textContent);
    expect(choices).toEqual(["Todos", "Rascunhos", "Publicados"]);
  });

  it("offers the producer, region and grape as fields named by their placeholders", async () => {
    // when
    const filters = await filtersOf(anOwner({ products: ["cellar"] }));

    // then
    const fields = await filters.findAllByRole("combobox");
    expect(fields.map((field) => field.getAttribute("aria-label"))).toEqual([
      "Producer",
      "Region",
      "Grape",
    ]);
    expect(fields.map((field) => field.getAttribute("placeholder"))).toEqual([
      "Producer",
      "Region",
      "Grape",
    ]);
  });

  it("names its fields in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });

    // when
    const filters = await filtersOf({ ...owner, me: aMe({ language: "pt" }) });

    // then
    const fields = await filters.findAllByRole("combobox");
    expect(fields.map((field) => field.getAttribute("aria-label"))).toEqual([
      "Produtor",
      "Região",
      "Casta",
    ]);
  });

  it("offers Clear filters only while a filter is set", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const filters = await filtersOf(owner);
    await filters.findByRole("combobox", { name: "Producer" });
    expect(filters.queryByRole("button", { name: "Clear filters" })).toBeNull();

    // when
    await userEvent.type(filters.getByRole("combobox", { name: "Grape" }), "Baga{Enter}");

    // then
    expect(await filters.findByRole("button", { name: "Clear filters" })).toBeDefined();
  });

  it("clears every filter with Clear filters", async () => {
    // given
    const filters = await filtersOf(
      anOwner({ products: ["cellar"] }),
      "?status=DRAFT&producer=Niepoort&region=Douro&grape=Baga",
    );

    // when
    await userEvent.click(await filters.findByRole("button", { name: "Clear filters" }));

    // then
    expect(await filters.findByRole("radio", { name: "All", checked: true })).toBeDefined();
    const fields = filters.getAllByRole<HTMLInputElement>("combobox");
    expect(fields.map((field) => field.value)).toEqual(["", "", ""]);
    expect(filters.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });
});
