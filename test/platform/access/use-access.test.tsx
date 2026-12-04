import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { renderInAccount } from "./in-account";
import { useAccess } from "@/platform/access/use-access";

function Says() {
  const { can } = useAccess();
  return (
    <ul>
      <li>change: {String(can("account:details:change"))}</li>
      <li>language: {String(can("identity:me:change-language"))}</li>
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
});
