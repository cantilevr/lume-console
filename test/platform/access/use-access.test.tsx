import { anAccount } from "@test/builders/account";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInAccount } from "./in-account";
import { useAccess } from "@/platform/access/use-access";

function Says() {
  const { can, hasModule } = useAccess();

  return (
    <ul>
      <li>change: {String(can("account:details:change"))}</li>
      <li>language: {String(can("identity:me:change-language"))}</li>
      <li>cellar: {String(hasModule("cellar"))}</li>
    </ul>
  );
}

describe("useAccess", () => {
  it("holds what the account's permissions say", async () => {
    // when
    renderInAccount(anAccount({ permissions: ["account:details:change"] }), Says);

    // then
    expect(await screen.findByText("change: true")).toBeDefined();
  });

  it("doesn't hold an account's permission the account doesn't give", async () => {
    // when
    renderInAccount(anAccount({ permissions: ["account:accounts:view"] }), Says);

    // then
    expect(await screen.findByText("change: false")).toBeDefined();
  });

  it("always holds what a person holds outside any account", async () => {
    // when
    renderInAccount(anAccount({ permissions: [] }), Says);

    // then
    expect(await screen.findByText("language: true")).toBeDefined();
  });

  it("has Cellar's module when Cellar is on and its list permission is held", async () => {
    // when
    renderInAccount(anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] }), Says);

    // then
    expect(await screen.findByText("cellar: true")).toBeDefined();
  });

  it.each([
    ["Cellar is off", anAccount({ products: ["menu"], permissions: ["cellar:wines:list"] })],
    ["the list permission isn't held", anAccount({ products: ["cellar"], permissions: [] })],
  ])("hasn't Cellar's module when %s", async (_, account) => {
    // when
    renderInAccount(account, Says);

    // then
    expect(await screen.findByText("cellar: false")).toBeDefined();
  });
});
