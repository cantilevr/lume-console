import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";

type Props = {
  run: (values: { email: string }) => Promise<unknown>;
};

function EmailForm({ run }: Props) {
  const form = useLumeForm({
    schema: schemas.RequestSignInLinkBody,
    defaults: { email: "" },
    action: { run, pending: false },
  });
  return (
    <LumeForm form={form}>
      <TextField form={form} name="email" label="Email" />
    </LumeForm>
  );
}

describe("LumeForm", () => {
  it("runs the action when you press Enter", async () => {
    // given
    const run = vi.fn(async () => undefined);
    const user = userEvent.setup();
    render(<EmailForm run={run} />);

    // when
    await user.type(screen.getByLabelText("Email"), "ana@casaferreira.pt{Enter}");

    // then
    await vi.waitFor(() => expect(run).toHaveBeenCalledWith({ email: "ana@casaferreira.pt" }));
  });
});
