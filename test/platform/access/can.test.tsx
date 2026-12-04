import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { renderInAccount } from "./in-account";
import { Can } from "@/platform/access/can";

function Page() {
  return (
    <>
      <h1>Details</h1>
      <Can action={{ permission: "account:details:change" }}>
        <button>Save</button>
      </Can>
    </>
  );
}

describe("Can", () => {
  it("draws its children when the action's permission is held", async () => {
    // when
    renderInAccount(anAccount({ permissions: ["account:details:change"] }), Page);

    // then
    expect(await screen.findByRole("button", { name: "Save" })).toBeDefined();
  });

  it("hides them when it isn't, rather than disabling them", async () => {
    // when
    renderInAccount(anAccount({ permissions: ["account:accounts:view"] }), Page);

    // then
    expect(await screen.findByRole("heading", { name: "Details" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });
});
