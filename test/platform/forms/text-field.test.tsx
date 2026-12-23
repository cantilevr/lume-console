import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";

function EmailField() {
  const form = useLumeForm({
    schema: schemas.RequestSignInLinkBody,
    defaults: { email: "" },
    action: { run: async () => undefined, pending: false },
  });

  return (
    <LumeForm form={form}>
      <TextField form={form} name="email" label="Email" description="Where the link goes." />
    </LumeForm>
  );
}

describe("TextField", () => {
  it("ties its label and description to the input", () => {
    // when
    render(<EmailField />);

    // then
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(screen.getByText("Where the link goes.").id).toBe(
      input.getAttribute("aria-describedby"),
    );
  });

  it("shows its error in place of the description, tied to the input", async () => {
    // given
    const user = userEvent.setup();
    render(<EmailField />);

    // when
    await user.click(screen.getByLabelText("Email"));
    await user.tab();

    // then
    const input = screen.getByLabelText("Email");
    const error = await screen.findByText("Enter your email.");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(error.id).toBe(input.getAttribute("aria-describedby"));
    expect(screen.queryByText("Where the link goes.")).toBeNull();
  });
});
