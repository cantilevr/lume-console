import { requestSignInLink, schemas } from "@cantilevr/lume-api-client";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { FormAlert } from "@/platform/errors/form-alert";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";

type Props = {
  unreachableText?: string;
};

function EmailForm({ unreachableText }: Props) {
  const form = useLumeForm({
    schema: schemas.RequestSignInLinkBody,
    defaults: { email: "" },
    action: { run: (values) => requestSignInLink(values), pending: false },
    unreachableText,
  });
  return (
    <LumeForm form={form}>
      <FormAlert failure={form.failure} />
      <TextField form={form} name="email" label="Email" />
      <button type="submit">Send</button>
    </LumeForm>
  );
}

function recordSentBodies() {
  const sent: unknown[] = [];
  api.use(
    http.post(`${apiUrl}/identity/sign-in-links`, async ({ request }) => {
      sent.push(await request.json());
      return new HttpResponse(null, { status: 202 });
    }),
  );
  return sent;
}

async function sendEmail(email: string) {
  const user = userEvent.setup();
  render(<EmailForm />);
  if (email) await user.type(screen.getByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Send" }));
  return user;
}

describe("useLumeForm", () => {
  it("shows a field refused before sending under it, and sends nothing", async () => {
    // given
    const sent = recordSentBodies();

    // when
    await sendEmail("");

    // then
    expect(await screen.findByText("Enter your email.")).toBeDefined();
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
    expect(sent).toEqual([]);
  });

  it("checks a field when you first leave it", async () => {
    // given
    const user = userEvent.setup();
    render(<EmailForm />);

    // when
    await user.type(screen.getByLabelText("Email"), "ana@");
    await user.tab();

    // then
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();
  });

  it("moves focus to the first field with an error", async () => {
    // when
    await sendEmail("");

    // then
    await screen.findByText("Enter your email.");
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  });

  it("trims text before it's sent", async () => {
    // given
    const sent = recordSentBodies();

    // when
    await sendEmail("  ana@casaferreira.pt  ");

    // then
    await expect.poll(() => sent).toEqual([{ email: "ana@casaferreira.pt" }]);
  });

  it("shows a field the API refused under it", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "email", code: "identity.email.unknown", params: {} }],
      }),
    );

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText("No account uses this email. Check it, or ask whoever invited you."),
    ).toBeDefined();
    expect(screen.queryByText("Check the fields marked.")).toBeNull();
  });

  it("shows a refusal not tied to a field in the alert, with no reference", async () => {
    // given
    api.use(refuse("post", "/identity/sign-in-links", 409, "command.in_progress", { traceId }));

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText("This is still being saved. Wait a moment and try again."),
    ).toBeDefined();
    expect(screen.queryByText(/Reference/)).toBeNull();
  });

  it("says it couldn't save when there's no answer, with no reference", async () => {
    // given
    api.use(noAnswer("post", "/identity/sign-in-links"));

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText("Couldn't save. Check your connection and try again."),
    ).toBeDefined();
    expect(screen.queryByText(/Reference/)).toBeNull();
  });

  it("says it couldn't save on a 5xx, with the reference", async () => {
    // given
    api.use(refuse("post", "/identity/sign-in-links", 500, "server.error", { traceId }));

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText("Couldn't save. Check your connection and try again."),
    ).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
  });

  it("shows a code with no sentence with the reference", async () => {
    // given
    api.use(refuse("post", "/identity/sign-in-links", 400, "identity.something.new", { traceId }));

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(await screen.findByText("This couldn't be done.")).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
  });

  it("says what the form names when there's no answer", async () => {
    // given
    api.use(noAnswer("post", "/identity/sign-in-links"));
    const user = userEvent.setup();
    render(<EmailForm unreachableText="Couldn't send the link. Try again." />);

    // when
    await user.type(screen.getByLabelText("Email"), "ana@casaferreira.pt");
    await user.click(screen.getByRole("button", { name: "Send" }));

    // then
    expect(await screen.findByText("Couldn't send the link. Try again.")).toBeDefined();
  });

  it("takes the alert away as you type", async () => {
    // given
    api.use(noAnswer("post", "/identity/sign-in-links"));
    const user = await sendEmail("ana@casaferreira.pt");
    await screen.findByText("Couldn't save. Check your connection and try again.");

    // when
    await user.type(screen.getByLabelText("Email"), "x");

    // then
    expect(screen.queryByText("Couldn't save. Check your connection and try again.")).toBeNull();
  });

  it("moves focus to the first field the API refused", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "email", code: "identity.email.unknown", params: {} }],
      }),
    );

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    await screen.findByText("No account uses this email. Check it, or ask whoever invited you.");
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  });

  it("shows a field refusal only a bug in Console can cause in the alert, with the reference", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "emial", code: "request.field.unknown", params: {} }],
        traceId,
      }),
    );

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText(
        "Something went wrong. Try again, and if it keeps happening, send us the reference.",
      ),
    ).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
    expect(screen.queryByText("Check the fields marked.")).toBeNull();
  });

  it("shows a refusal for a field the form doesn't have in the alert, with the reference", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "name", code: "name.required", params: {} }],
        traceId,
      }),
    );

    // when
    await sendEmail("ana@casaferreira.pt");

    // then
    expect(
      await screen.findByText(
        "Something went wrong. Try again, and if it keeps happening, send us the reference.",
      ),
    ).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
  });

  it.each(["access.denied", "product.off"])(
    "shows no alert on a 403 %s, which the toast tells",
    async (code) => {
      // given
      api.use(refuse("post", "/identity/sign-in-links", 403, code));

      // when
      await sendEmail("ana@casaferreira.pt");

      // then
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );
});
