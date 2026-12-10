import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner } from "../../../builders/people";
import { aWine } from "../../../builders/wine";
import { answer, api } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

async function statusFilterOf(person: Person) {
  const [account] = person.accounts;
  api.use(answer("get", `/accounts/${account.id}/cellar/wines`, aPageOf([aWine()])));
  renderRoute(`/accounts/${account.id}/cellar/wines`, { as: person });
  return screen.findByRole("radiogroup");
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
});
