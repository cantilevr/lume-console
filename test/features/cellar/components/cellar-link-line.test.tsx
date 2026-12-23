import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { type Person, renderRoute } from "@/platform/testing/render-route";

async function cellarLineOf(person: Person) {
  renderRoute(`/accounts/${person.accounts[0]?.id}/settings/shared-link`, { as: person });
  const main = within(await screen.findByRole("main"));
  const name = await main.findByText("Cellar");
  const line = name.closest<HTMLElement>("[data-slot=link-row]");
  if (!line) throw new Error("no Cellar line");

  return within(line);
}

describe("CellarLinkLine", () => {
  it("shows the account's link, with Copy and Open", async () => {
    // when
    const line = await cellarLineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // then
    expect(line.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    expect(line.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(line.getByRole("link", { name: "Open" }).getAttribute("href")).toBe(
      "https://cellar.lumeserve.com/quinta-x",
    );
  });

  it("says nothing of WhatsApp when the account has one", async () => {
    // when
    const line = await cellarLineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // then
    expect(line.queryByRole("alert")).toBeNull();
  });

  it("warns that buyers can't contact you or send a cart without WhatsApp, with Add WhatsApp to the details", async () => {
    // given
    const owner = anOwner({ address: "quinta-x", products: ["cellar"], whatsapp: null });

    // when
    const line = await cellarLineOf(owner);

    // then
    expect(line.getByRole("alert").textContent).toContain(
      "Buyers can browse, but can't contact you or send you a cart until you add your WhatsApp.",
    );
    expect(line.getByRole("link", { name: "Add WhatsApp" }).getAttribute("href")).toBe(
      `/accounts/${owner.accounts[0]?.id}/settings/details`,
    );
  });

  it("warns without Add WhatsApp to someone who may not change the details", async () => {
    // given
    const someone = anOwnerWithout(["account:details:change"], {
      address: "quinta-x",
      products: ["cellar"],
      whatsapp: null,
    });

    // when
    const line = await cellarLineOf(someone);

    // then
    expect(line.getByRole("alert").textContent).toBe(
      "Buyers can browse, but can't contact you or send you a cart until you add your WhatsApp.",
    );
    expect(line.queryByRole("link", { name: "Add WhatsApp" })).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ address: "quinta-x", products: ["cellar"], whatsapp: null });

    // when
    const line = await cellarLineOf({ ...owner, me: { ...owner.me, language: "pt" } });

    // then
    expect(line.getByRole("button", { name: "Copiar" })).toBeDefined();
    expect(line.getByRole("link", { name: "Abrir" })).toBeDefined();
    expect(line.getByRole("link", { name: "Adicionar WhatsApp" })).toBeDefined();
    expect(
      line.getByText(
        "Os compradores podem ver os vinhos, mas não o podem contactar nem enviar um carrinho até adicionar o seu WhatsApp.",
      ),
    ).toBeDefined();
  });
});
