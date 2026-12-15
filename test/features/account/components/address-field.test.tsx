import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AddressClaim } from "@/features/account/api/use-claim-address";
import { AddressField } from "@/features/account/components/address-field";
import { LumeForm } from "@/platform/forms/lume-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";

type Props = {
  address?: string;
  hasAddress?: boolean;
  run?: (values: AddressClaim) => Promise<unknown>;
};

function AddressForm({ address = "", hasAddress = false, run = async () => undefined }: Props) {
  const form = useLumeForm({
    schema: schemas.ClaimAddressBody,
    defaults: { address },
    action: { run, pending: false },
  });
  return (
    <LumeForm form={form}>
      <AddressField form={form} hasAddress={hasAddress} />
      <button type="submit">Save</button>
    </LumeForm>
  );
}

function addressField() {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Address" });
}

describe("AddressField", () => {
  it("asks for an address when there's none yet, described by its fixed prefix", () => {
    // when
    render(<AddressForm />);

    // then
    expect(screen.getByText("cellar.lumeserve.com/")).toBeDefined();
    expect(
      screen.getByRole("textbox", {
        description: "cellar.lumeserve.com/ Choose the address buyers will see.",
      }),
    ).toBe(addressField());
  });

  it("gives its rules as the hint once there's an address", () => {
    // when
    render(<AddressForm address="casa-ferreira" hasAddress />);

    // then
    expect(addressField().value).toBe("casa-ferreira");
    expect(
      screen.getByRole("textbox", {
        description: "cellar.lumeserve.com/ 3 to 40 letters, digits and hyphens.",
      }),
    ).toBe(addressField());
  });

  it("lowercases what's typed, and holds it so", async () => {
    // given
    const user = userEvent.setup();
    const run = vi.fn(async () => undefined);
    render(<AddressForm run={run} />);

    // when
    await user.type(addressField(), "Quinta-X");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(addressField().value).toBe("quinta-x");
    expect(run).toHaveBeenCalledExactlyOnceWith({ address: "quinta-x" });
  });

  it("keeps the caret where it was when a capital is typed inside the address", async () => {
    // given
    const user = userEvent.setup();
    render(<AddressForm address="quintax" hasAddress />);
    addressField().focus();
    addressField().setSelectionRange(6, 6);

    // when
    await user.keyboard("-X");

    // then
    expect(addressField().value).toBe("quinta-xx");
    expect(addressField().selectionStart).toBe(8);
  });

  it("is still described by its prefix when it shows an error", async () => {
    // given
    const user = userEvent.setup();
    render(<AddressForm />);

    // when
    await user.type(addressField(), "-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByRole("textbox", {
        description:
          "cellar.lumeserve.com/ Use 3 to 40 lowercase letters, digits and single hyphens, not at the start or end.",
      }),
    ).toBe(addressField());
  });
});
