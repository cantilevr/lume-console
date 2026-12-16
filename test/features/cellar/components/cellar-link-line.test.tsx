import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  it("shows the account's link, and copies it", async () => {
    // given
    const user = userEvent.setup();
    const line = await cellarLineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // when
    await user.click(line.getByRole("button", { name: "Copy" }));

    // then
    expect(line.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    expect(await navigator.clipboard.readText()).toBe("https://cellar.lumeserve.com/quinta-x");
    expect(line.getByRole("button", { name: "Copied" })).toBeDefined();
  });

  it("opens the link in a new tab", async () => {
    // when
    const line = await cellarLineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // then
    const open = line.getByRole("link", { name: "Open" });
    expect(open.getAttribute("href")).toBe("https://cellar.lumeserve.com/quinta-x");
    expect(open.getAttribute("target")).toBe("_blank");
  });

  it("says nothing of WhatsApp when the account has one", async () => {
    // when
    const line = await cellarLineOf(anOwner({ address: "quinta-x", products: ["cellar"] }));

    // then
    expect(line.queryByRole("alert")).toBeNull();
  });

  it("warns that buyers can't contact you without WhatsApp, with Add WhatsApp to the details", async () => {
    // given
    const owner = anOwner({ address: "quinta-x", products: ["cellar"], whatsapp: null });

    // when
    const line = await cellarLineOf(owner);

    // then
    expect(line.getByRole("alert").textContent).toContain(
      "Buyers can browse, but can't contact you until you add your WhatsApp.",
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
      "Buyers can browse, but can't contact you until you add your WhatsApp.",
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
        "Os compradores podem ver os vinhos, mas não o podem contactar até adicionar o seu WhatsApp.",
      ),
    ).toBeDefined();
  });
});
