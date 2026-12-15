import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AddressClaim } from "@/features/account/api/use-claim-address";
import { AddressField } from "@/features/account/components/address-field";
import { LumeForm } from "@/platform/forms/lume-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";

type Props = {
  run?: (values: AddressClaim) => Promise<unknown>;
};

function AddressForm({ run = async () => undefined }: Props) {
  const form = useLumeForm({
    schema: schemas.ClaimAddressBody,
    defaults: { address: "" },
    action: { run, pending: false },
  });
  return (
    <LumeForm form={form}>
      <AddressField form={form} name="address" label="Address" description="The hint." />
      <button type="submit">Save</button>
    </LumeForm>
  );
}

describe("AddressField", () => {
  it("shows the address after its fixed prefix, which describes it with the hint", () => {
    // when
    render(<AddressForm />);

    // then
    const address = screen.getByRole("textbox", { name: "Address" });
    expect(screen.getByText("cellar.lumeserve.com/")).toBeDefined();
    expect(address.getAttribute("aria-describedby")?.split(" ").length).toBe(2);
    expect(screen.getByRole("textbox", { description: "cellar.lumeserve.com/ The hint." })).toBe(
      address,
    );
  });

  it("lowercases what's typed, and holds it so", async () => {
    // given
    const user = userEvent.setup();
    const run = vi.fn(async () => undefined);
    render(<AddressForm run={run} />);

    // when
    await user.type(screen.getByRole("textbox", { name: "Address" }), "Quinta-X");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(screen.getByRole("textbox", { name: "Address" })).toHaveProperty("value", "quinta-x");
    expect(run).toHaveBeenCalledExactlyOnceWith({ address: "quinta-x" });
  });

  it("shows its error under it, in place of the hint, and still names the prefix", async () => {
    // given
    const user = userEvent.setup();
    render(<AddressForm />);

    // when
    await user.type(screen.getByRole("textbox", { name: "Address" }), "-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    const address = screen.getByRole("textbox", { name: "Address" });
    expect(
      await screen.findByText(
        "Use 3 to 40 lowercase letters, digits and single hyphens, not at the start or end.",
      ),
    ).toBeDefined();
    expect(address.getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByText("The hint.")).toBeNull();
    expect(address.getAttribute("aria-describedby")?.split(" ").length).toBe(2);
  });
});
