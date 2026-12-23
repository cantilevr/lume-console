import { schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderAddingForm } from "./adding-form";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";

type Props = {
  run: (values: { email: string }) => Promise<unknown>;
  onSubmit?: (event: React.SubmitEvent<HTMLFormElement>) => void;
};

function EmailForm({ run, onSubmit }: Props) {
  const form = useLumeForm({
    schema: schemas.RequestSignInLinkBody,
    defaults: { email: "" },
    action: { run, pending: false },
  });

  return (
    <LumeForm form={form} onSubmit={onSubmit}>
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

  it("gives Enter to its onSubmit, in place of saving", async () => {
    // given
    const run = vi.fn(async () => undefined);
    const onSubmit = vi.fn((event: React.SubmitEvent<HTMLFormElement>) => event.preventDefault());
    const user = userEvent.setup();
    render(<EmailForm run={run} onSubmit={onSubmit} />);

    // when
    await user.type(screen.getByLabelText("Email"), "ana@casaferreira.pt{Enter}");

    // then
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(run).not.toHaveBeenCalled();
  });

  it("leaves a form that adds without asking while nothing is typed", async () => {
    // given
    const user = userEvent.setup();
    renderAddingForm();

    // when
    await user.click(await screen.findByRole("link", { name: "Cancel" }));

    // then
    expect(await screen.findByRole("heading", { name: "Elsewhere" })).toBeDefined();
  });

  it("asks before leaving a form that adds once something is typed", async () => {
    // given
    const user = userEvent.setup();
    renderAddingForm();
    await user.type(await screen.findByLabelText("Producer"), "Niepoort");

    // when
    await user.click(screen.getByRole("link", { name: "Cancel" }));

    // then
    expect(await screen.findByRole("alertdialog", { name: "Discard your changes?" })).toBeDefined();
  });
});
