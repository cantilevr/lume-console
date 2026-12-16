import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { answer, api } from "@/platform/testing/api";
import { type Person, renderRoute } from "@/platform/testing/render-route";

async function lineOf(person: Person) {
  const accountId = person.accounts[0]?.id ?? "";
  api.use(answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])));
  renderRoute(`/accounts/${accountId}/cellar/wines`, { as: person });
  const title = await screen.findByRole("heading", { level: 1, name: /Wines|Vinhos/ });
  const header = title.parentElement;
  if (!header) throw new Error("no header");
  return within(header);
}

describe("SharedLinkLine", () => {
  it("shows the account's link, with Copy and Open", async () => {
    // when
    const line = await lineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // then
    expect(line.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    expect(line.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(line.getByRole("link", { name: "Open" }).getAttribute("href")).toBe(
      "https://cellar.lumeserve.com/quinta-x",
    );
  });

  it("asks for a shared link without an address, linking to Shared link", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });

    // when
    const line = await lineOf(owner);

    // then
    expect(
      line
        .getByRole("link", { name: "Set the shared link to show your published wines." })
        .getAttribute("href"),
    ).toBe(`/accounts/${owner.accounts[0]?.id}/settings/shared-link`);
  });

  it("says there's no shared link yet to someone who may not set one", async () => {
    // when
    const line = await lineOf(anOwnerWithout(["account:address:claim"], { products: ["cellar"] }));

    // then
    expect(line.getByText("No shared link yet.")).toBeDefined();
    expect(line.queryByRole("link")).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = {
      ...anOwner({ address: "quinta-x", products: ["cellar"] }),
      me: aMe({ language: "pt" }),
    };

    // when
    const line = await lineOf(owner);

    // then
    expect(line.getByRole("button", { name: "Copiar" })).toBeDefined();
    expect(line.getByRole("link", { name: "Abrir" })).toBeDefined();
  });

  it("asks for a shared link in Portuguese", async () => {
    // given
    const owner = { ...anOwner({ products: ["cellar"] }), me: aMe({ language: "pt" }) };

    // when
    const line = await lineOf(owner);

    // then
    expect(
      line.getByRole("link", {
        name: "Defina o link partilhado para mostrar os vinhos publicados.",
      }),
    ).toBeDefined();
  });

  it("says there's no shared link yet in Portuguese", async () => {
    // given
    const someone = anOwnerWithout(["account:address:claim"], { products: ["cellar"] });

    // when
    const line = await lineOf({ ...someone, me: aMe({ language: "pt" }) });

    // then
    expect(line.getByText("Ainda sem link partilhado.")).toBeDefined();
  });
});
