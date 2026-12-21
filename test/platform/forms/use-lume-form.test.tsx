import { type AddWineRequest, requestSignInLink, schemas } from "@cantilevr/lume-api-client";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { aWine } from "../../builders/wine";
import { renderAddingForm, winesPath as addingPath } from "./adding-form";
import { accountId, anAnswer, recordSaves, renderEditingForm } from "./editing-form";
import { recordAdds as recordWines, renderWineForm, winesPath } from "./wine-form";
import { FormAlert } from "@/platform/errors/form-alert";
import { LumeForm } from "@/platform/forms/lume-form";
import { NumberField } from "@/platform/forms/number-field";
import { TextField } from "@/platform/forms/text-field";
import { type LinkFor, useLumeForm } from "@/platform/forms/use-lume-form";
import { answer, answerOnRelease, api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";

type Props = {
  unreachableText?: string;
  linkFor?: LinkFor;
};

function EmailForm({ unreachableText, linkFor }: Props) {
  const form = useLumeForm({
    schema: schemas.RequestSignInLinkBody,
    defaults: { email: "" },
    action: { run: (values) => requestSignInLink(values), pending: false },
    unreachableText,
    linkFor,
  });
  return (
    <LumeForm form={form}>
      <FormAlert failure={form.failure} />
      <TextField form={form} name="email" label="Email" />
      <button type="submit">Send</button>
      {form.methods.formState.isSubmitSuccessful && <p>Submitted</p>}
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

  it("links a refusal in the alert to what linkFor answers for it", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", "/identity/sign-in-links", 409, "identity.person.unknown", {
        params: { person: "p1" },
      }),
    );
    render(
      <EmailForm
        linkFor={({ code, params }) => <a href={`/${code}/${String(params.person)}`}>Open it</a>}
      />,
    );
    await user.type(screen.getByLabelText("Email"), "ana@casaferreira.pt");

    // when
    await user.click(screen.getByRole("button", { name: "Send" }));

    // then
    expect((await screen.findByRole("link", { name: "Open it" })).getAttribute("href")).toBe(
      "/identity.person.unknown/p1",
    );
  });

  it("draws no link when linkFor answers none", async () => {
    // given
    const user = userEvent.setup();
    api.use(refuse("post", "/identity/sign-in-links", 409, "command.in_progress"));
    render(<EmailForm linkFor={() => null} />);
    await user.type(screen.getByLabelText("Email"), "ana@casaferreira.pt");

    // when
    await user.click(screen.getByRole("button", { name: "Send" }));

    // then
    expect(
      await screen.findByText("This is still being saved. Wait a moment and try again."),
    ).toBeDefined();
    expect(screen.queryByRole("link")).toBeNull();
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
      await screen.findByText("Submitted");
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("refuses a field holding a value of another type than its schema's under it", async () => {
    // given
    const user = userEvent.setup();
    renderWineForm((form) => <TextField form={form} name="vintage" label="Vintage" />);

    // when
    await user.type(screen.getByLabelText("Vintage"), "two thousand");
    await user.tab();

    // then
    expect(
      await screen.findByText(
        "Something went wrong. Try again, and if it keeps happening, send us the reference.",
      ),
    ).toBeDefined();
  });
});

describe("useLumeForm, when it checks a field", () => {
  it("shows no error while you type in a field already left, until you leave it again", async () => {
    // given
    const user = userEvent.setup();
    render(<EmailForm />);
    const email = screen.getByLabelText("Email");
    await user.type(email, "ana@casaferreira.pt");
    await user.tab();

    // when
    await user.clear(email);
    await user.type(email, "ana@");

    // then
    expect(screen.queryByText("Enter a valid email address.")).toBeNull();
    await user.tab();
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();
  });

  it("takes an error away as you type, once it's fixed", async () => {
    // given
    const user = userEvent.setup();
    render(<EmailForm />);
    const email = screen.getByLabelText("Email");
    await user.type(email, "ana@");
    await user.tab();
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();

    // when
    await user.type(email, "casaferreira.pt");

    // then
    await waitFor(() => expect(screen.queryByText("Enter a valid email address.")).toBeNull());
    expect(document.activeElement).toBe(email);
  });

  it("changes an error Save showed as you type, and takes it away once it's fixed", async () => {
    // given
    const user = await sendEmail("");
    expect(await screen.findByText("Enter your email.")).toBeDefined();
    const email = screen.getByLabelText("Email");

    // when
    await user.type(email, "ana@");

    // then
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();
    await user.type(email, "casaferreira.pt");
    await waitFor(() => expect(screen.queryByText("Enter a valid email address.")).toBeNull());
  });

  it("checks a field with no error again on the next Save, not when it's left, once the form was saved", async () => {
    // given
    const sent = recordSentBodies();
    const user = await sendEmail("");
    const email = screen.getByLabelText("Email");
    await user.type(email, "ana@casaferreira.pt");
    await waitFor(() => expect(screen.queryByText("Enter your email.")).toBeNull());

    // when
    await user.clear(email);
    await user.type(email, "ana@");
    await user.tab();

    // then
    expect(screen.queryByText("Enter a valid email address.")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("keeps the API's refusal of a field when it's left, and takes it away once it changes", async () => {
    // given
    api.use(
      refuse("post", "/identity/sign-in-links", 422, "request.invalid", {
        errors: [{ field: "email", code: "identity.email.unknown", params: {} }],
      }),
    );
    const refusal = "No account uses this email. Check it, or ask whoever invited you.";
    const user = await sendEmail("ana@casaferreira.pt");
    expect(await screen.findByText(refusal)).toBeDefined();

    // when
    await user.tab();

    // then
    expect(screen.getByText(refusal)).toBeDefined();
    await user.type(screen.getByLabelText("Email"), "x");
    await waitFor(() => expect(screen.queryByText(refusal)).toBeNull());
  });
});

describe("useLumeForm, editing what's saved", () => {
  async function renderForm() {
    const user = userEvent.setup();
    renderEditingForm();
    await screen.findByLabelText("Name");
    return user;
  }

  it("sends only the fields you changed, with the version it opened with", async () => {
    // given
    const sent = recordSaves();
    const user = await renderForm();

    // when
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Adega Ferreira");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ name: "Adega Ferreira", version: 3 }]);
  });

  it("sends every field, with the version it opened with, when it sends the whole", async () => {
    // given
    const sent = recordSaves();
    const user = userEvent.setup();
    renderEditingForm({ sends: "whole" });
    await screen.findByLabelText("Name");

    // when
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Adega Ferreira");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect
      .poll(() => sent)
      .toEqual([{ name: "Adega Ferreira", whatsapp: "+351 912 345 678", version: 3 }]);
  });

  it("answers that it saved once the save is done", async () => {
    // given
    recordSaves();
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), " Lda");

    // when
    await user.click(screen.getByRole("button", { name: "Save from outside the form" }));

    // then
    expect(await screen.findByText("It saved")).toBeDefined();
  });

  it("answers that it didn't save when a field is refused before sending", async () => {
    // given
    const sent = recordSaves();
    const user = await renderForm();
    await user.clear(screen.getByLabelText("Name"));

    // when
    await user.click(screen.getByRole("button", { name: "Save from outside the form" }));

    // then
    expect(await screen.findByText("It didn't save")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("answers that it didn't save when the API refuses it", async () => {
    // given
    api.use(refuse("patch", `/accounts/${accountId}`, 409, "conflict.stale"));
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), " Lda");

    // when
    await user.click(screen.getByRole("button", { name: "Save from outside the form" }));

    // then
    expect(await screen.findByText("It didn't save")).toBeDefined();
  });

  it("focuses the first field with an error when asked", async () => {
    // given
    recordSaves();
    const user = await renderForm();
    await user.clear(screen.getByLabelText("Name"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    await user.click(screen.getByRole("button", { name: "Focus the first error" }));

    // then
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("sends an emptied optional field as null", async () => {
    // given
    const sent = recordSaves();
    const user = await renderForm();

    // when
    await user.clear(screen.getByLabelText("WhatsApp"));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ whatsapp: null, version: 3 }]);
  });

  it("counts a trailing space as no change", async () => {
    // given
    const user = await renderForm();

    // when
    await user.type(screen.getByLabelText("Name"), "  ");

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  });

  it("takes a version this page moved on from its own, keeping what was typed", async () => {
    // given
    const sent = recordSaves();
    const user = userEvent.setup();
    renderEditingForm();
    await user.type(await screen.findByLabelText("Name"), "!");

    // when
    await user.click(
      screen.getByRole("button", { name: "Changed elsewhere on this page, from 3 to 7" }),
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ name: "Casa Ferreira!", version: 7 }]);
  });

  it("waits its turn, then sends the version the page moved on to meanwhile", async () => {
    // given
    const sent = recordSaves();
    const user = userEvent.setup();
    let endTurn = () => {};
    const turnEnded = new Promise<void>((resolve) => (endTurn = resolve));
    onTestFinished(endTurn);
    renderEditingForm({
      inTurn: async (work) => {
        await turnEnded;
        return work();
      },
    });
    await user.type(await screen.findByLabelText("Name"), "!");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(
      screen.getByRole("button", { name: "Changed elsewhere on this page, from 3 to 7" }),
    );
    endTurn();

    // then
    await expect.poll(() => sent).toEqual([{ name: "Casa Ferreira!", version: 7 }]);
  });

  it("keeps its own version when the page moved on from another", async () => {
    // given
    const sent = recordSaves();
    const user = userEvent.setup();
    renderEditingForm();
    await user.type(await screen.findByLabelText("Name"), "!");

    // when
    await user.click(
      screen.getByRole("button", { name: "Changed elsewhere on this page, from 5 to 9" }),
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ name: "Casa Ferreira!", version: 3 }]);
  });

  it("starts from the answer, so the next save carries its version", async () => {
    // given
    const sent = recordSaves([
      anAnswer({ name: "Adega Ferreira", version: 4 }),
      anAnswer({ name: "Adega", version: 5 }),
    ]);
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Adega Ferreira"),
    );

    // when
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Adega");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect
      .poll(() => sent)
      .toEqual([
        { name: "Casa Ferreira!", version: 3 },
        { name: "Adega", version: 4 },
      ]);
  });

  it("shows a stale save's alert, and Load the latest puts the latest values in the form", async () => {
    // given
    api.use(
      refuse("patch", `/accounts/${accountId}`, 409, "conflict.stale"),
      answer("get", `/accounts/${accountId}`, anAnswer({ name: "Adega do Porto", version: 7 })),
    );
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    await user.click(await screen.findByRole("button", { name: "Load the latest" }));

    // then
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Adega do Porto"),
    );
    expect(screen.queryByText("This was changed by someone else since you opened it.")).toBeNull();
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("says so when the latest can't load", async () => {
    // given
    api.use(
      refuse("patch", `/accounts/${accountId}`, 409, "conflict.stale"),
      noAnswer("get", `/accounts/${accountId}`),
    );
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    await user.click(await screen.findByRole("button", { name: "Load the latest" }));

    // then
    expect(await screen.findByText("Check your connection and try again.")).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Casa Ferreira!");
  });

  it("sends the latest version once it's loaded", async () => {
    // given
    let saves = 0;
    const sent: unknown[] = [];
    api.use(
      http.patch(`${apiUrl}/accounts/${accountId}`, async ({ request }) => {
        sent.push(await request.json());
        saves += 1;
        return saves === 1
          ? HttpResponse.json(
              { type: "about:blank", status: 409, code: "conflict.stale" },
              { status: 409, headers: { "Content-Type": "application/problem+json" } },
            )
          : HttpResponse.json(anAnswer({ version: 8 }));
      }),
      answer("get", `/accounts/${accountId}`, anAnswer({ name: "Adega do Porto", version: 7 })),
    );
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(await screen.findByRole("button", { name: "Load the latest" }));
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Adega do Porto"),
    );

    // when
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toHaveLength(2);
    expect(sent[1]).toEqual({ name: "Adega do Porto!", version: 7 });
  });

  it("waits on Load the latest while it loads, with Save off", async () => {
    // given
    const latest = answerOnRelease("get", `/accounts/${accountId}`, anAnswer({ version: 7 }));
    api.use(refuse("patch", `/accounts/${accountId}`, 409, "conflict.stale"), latest.handler);
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    await user.click(await screen.findByRole("button", { name: "Load the latest" }));

    // then
    expect(screen.getByRole("button", { name: "Load the latest" }).getAttribute("aria-busy")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  });

  it("shows a refusal on the version, which has no field, in the alert with the reference", async () => {
    // given
    api.use(
      refuse("patch", `/accounts/${accountId}`, 422, "request.invalid", {
        errors: [{ field: "version", code: "request.field.malformed", params: {} }],
        traceId,
      }),
    );
    const user = await renderForm();
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByText(
        "Something went wrong. Try again, and if it keeps happening, send us the reference.",
      ),
    ).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
  });
});

describe("useLumeForm, adding", () => {
  function recordAdds() {
    const sent: AddWineRequest[] = [];
    const added = aWine();
    api.use(
      http.post(`${apiUrl}${addingPath}`, async ({ request }) => {
        sent.push((await request.json()) as AddWineRequest);
        return HttpResponse.json(added);
      }),
    );
    return { sent, added };
  }

  async function renderForm(onAdded = vi.fn()) {
    const user = userEvent.setup();
    renderAddingForm({ onAdded });
    await screen.findByLabelText("Producer");
    return { user, onAdded };
  }

  it("sends the whole form, and hands the answer on", async () => {
    // given
    const { sent, added } = recordAdds();
    const { user, onAdded } = await renderForm();

    // when
    await user.type(screen.getByLabelText("Producer"), "Niepoort");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await vi.waitFor(() => expect(onAdded).toHaveBeenCalledWith(added));
    expect(sent).toEqual([
      { producer: "Niepoort", name: null, grapes: [], notes: null, offers: [] },
    ]);
  });

  it("stays saving, adding nothing twice and staying put on Cancel, until it has moved on", async () => {
    // given
    const { sent } = recordAdds();
    let moveOn = () => {};
    const movedOn = new Promise<void>((resolve) => (moveOn = resolve));
    onTestFinished(moveOn);
    const { user, onAdded } = await renderForm(vi.fn(() => movedOn));
    await user.type(screen.getByLabelText("Producer"), "Niepoort");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(onAdded).toHaveBeenCalled());

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("link", { name: "Cancel" }));

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByLabelText("Producer").hasAttribute("readonly")).toBe(true);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Elsewhere" })).toBeNull();
    expect(sent).toHaveLength(1);
    moveOn();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(false),
    );
  });

  it("trims text inside a translated text, and leaves out a blank language", async () => {
    // given
    const { sent } = recordAdds();
    const { user, onAdded } = await renderForm();

    // when
    await user.type(screen.getByLabelText("Name"), " Reserva ");
    await user.type(screen.getByLabelText("Notes"), "   ");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await vi.waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(sent).toEqual([
      { producer: null, name: { pt: "Reserva" }, grapes: [], notes: null, offers: [] },
    ]);
  });

  it("counts a translated text and a list typed back as no change", async () => {
    // given
    const { user } = await renderForm();
    await user.type(screen.getByLabelText("Name"), "Reserva");
    await user.type(screen.getByLabelText("Grapes"), "Baga{Enter}");

    // when
    await user.clear(screen.getByLabelText("Name"));
    await user.click(screen.getByRole("button", { name: "Remove Baga" }));

    // then
    expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  });

  describe("with formats", () => {
    type User = ReturnType<typeof userEvent.setup>;

    const starting = [{ volumeMl: 750, units: 1 }];

    async function renderWithFormats() {
      const user = userEvent.setup();
      renderAddingForm({ offers: starting });
      await screen.findByLabelText("Producer");
      return user;
    }

    const save = () => screen.getByRole("button", { name: "Save" });

    it("counts a format added with nothing in it as no change", async () => {
      // given
      const user = await renderWithFormats();

      // when
      await user.click(screen.getByRole("button", { name: "Add a format" }));

      // then
      expect(save().hasAttribute("disabled")).toBe(true);
    });

    it.each([
      [
        "choosing its size",
        async (user: User) => {
          await user.click(screen.getAllByRole("combobox", { name: "Size" })[1]);
          await user.click(await screen.findByRole("option", { name: "750 ml" }));
        },
      ],
      [
        "typing its price",
        (user: User) => user.type(screen.getAllByRole("textbox", { name: "Price" })[1], "12"),
      ],
      [
        "typing its label",
        (user: User) =>
          user.type(screen.getAllByRole("textbox", { name: "Label" })[1], "Garrafeira"),
      ],
    ])("counts %s in an added format as a change", async (_, enter) => {
      // given
      const user = await renderWithFormats();
      await user.click(screen.getByRole("button", { name: "Add a format" }));

      // when
      await enter(user);

      // then
      expect(save().hasAttribute("disabled")).toBe(false);
    });

    it("counts a format removed, then added and entered again as it was, as no change", async () => {
      // given
      const user = userEvent.setup();
      renderAddingForm({
        offers: [{ volumeMl: 750, units: 1, price: { cents: 1250, currency: "EUR" } }],
      });
      await screen.findByLabelText("Producer");
      await user.click(screen.getByRole("button", { name: "Remove this format" }));
      await user.click(screen.getByRole("button", { name: "Add a format" }));

      // when
      await user.click(screen.getByRole("combobox", { name: "Size" }));
      await user.click(await screen.findByRole("option", { name: "750 ml" }));
      await user.type(screen.getByRole("textbox", { name: "Price" }), "12,50");

      // then
      expect(save().hasAttribute("disabled")).toBe(true);
    });

    it("counts removing a format that had something in it as a change", async () => {
      // given
      const user = await renderWithFormats();

      // when
      await user.click(screen.getByRole("button", { name: "Remove this format" }));

      // then
      expect(save().hasAttribute("disabled")).toBe(false);
    });

    it("still sends a format with nothing in it with other changes, so it's refused", async () => {
      // given
      const { sent } = recordAdds();
      const user = await renderWithFormats();
      await user.type(screen.getAllByRole("textbox", { name: "Price" })[0], "12");
      await user.click(screen.getByRole("button", { name: "Add a format" }));
      await user.type(screen.getByLabelText("Producer"), "Niepoort");

      // when
      await user.click(save());

      // then
      expect(await screen.findByText("Choose the size.")).toBeDefined();
      expect(sent).toEqual([]);
    });
  });

  it("shows the API's refusal of an item of a list under its field", async () => {
    // given
    api.use(
      refuse("post", addingPath, 422, "request.invalid", {
        errors: [{ field: "grapes[1]", code: "cellar.grape.too_long", params: { max: 120 } }],
      }),
    );
    const { user, onAdded } = await renderForm();
    await user.type(screen.getByLabelText("Grapes"), "Baga{Enter}Rufete{Enter}");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    expect(screen.getByLabelText("Grapes").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Grapes"));
    expect(screen.queryByText(/Something went wrong/)).toBeNull();
    expect(onAdded).not.toHaveBeenCalled();
  });

  it("shows the API's refusal of one language under its field", async () => {
    // given
    api.use(
      refuse("post", addingPath, 422, "request.invalid", {
        errors: [{ field: "name.pt", code: "listing.name.too_long", params: { max: 120 } }],
      }),
    );
    const { user } = await renderForm();
    await user.type(screen.getByLabelText("Name"), "Reserva");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 120 characters.")).toBeDefined();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });
});

describe("useLumeForm, with checks of its own", () => {
  const producerChecks = (wine: AddWineRequest) =>
    wine.producer === "Niepoort"
      ? [{ field: "producer", code: "cellar.producer.too_long", params: { max: 3 } }]
      : [];

  it("runs them on what's typed, trimmed, and shows their refusal under its field, sending nothing", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordWines();
    renderWineForm((form) => <TextField form={form} name="producer" label="Producer" />, {
      checks: producerChecks,
    });
    await user.type(screen.getByLabelText("Producer"), "Niepoort ");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 3 characters.")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByLabelText("Producer"));
    expect(sent).toEqual([]);
  });

  it("sends once they pass", async () => {
    // given
    const user = userEvent.setup();
    const sent = recordWines();
    renderWineForm((form) => <TextField form={form} name="producer" label="Producer" />, {
      checks: producerChecks,
    });
    await user.type(screen.getByLabelText("Producer"), "Quinta do Crasto");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() =>
      expect(sent).toEqual([{ producer: "Quinta do Crasto", grapes: [], offers: [] }]),
    );
  });
});

describe("useLumeForm, a refusal inside a list", () => {
  it("moves focus to the field the API's refusal names, not the list", async () => {
    // given
    const user = userEvent.setup();
    api.use(
      refuse("post", winesPath, 422, "request.invalid", {
        errors: [{ field: "offers[0].units", code: "listing.offer.units_invalid", params: {} }],
      }),
    );
    renderWineForm(
      (form) => (
        <NumberField
          form={form}
          name="offers.0.units"
          label="Units"
          decimals={0}
          invalidText="Enter 1 or more."
        />
      ),
      {
        defaults: {
          offers: [{ volumeMl: 750, units: 2, price: { cents: 1250, currency: "EUR" } }],
        },
      },
    );

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Enter 1 or more.")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByLabelText("Units"));
  });
});

describe("useLumeForm, holding while the page's own work runs", () => {
  function HeldForm({ work }: { work: () => Promise<string> }) {
    const form = useLumeForm({
      schema: schemas.RequestSignInLinkBody,
      defaults: { email: "" },
      action: { run: (values) => requestSignInLink(values), pending: false },
    });
    const [answered, setAnswered] = useState("");

    async function check() {
      try {
        setAnswered(await form.hold(work));
      } catch {
        setAnswered("failed");
      }
    }

    return (
      <LumeForm form={form}>
        <TextField form={form} name="email" label="Email" />
        <button type="button" onClick={() => void check()}>
          Check
        </button>
        {form.isSaving && <p>Held</p>}
        {answered && <p>{answered}</p>}
      </LumeForm>
    );
  }

  function work() {
    let settle: { resolve: (answer: string) => void; reject: () => void } = {
      resolve: () => {},
      reject: () => {},
    };
    const done = new Promise<string>((resolve, reject) => (settle = { resolve, reject }));
    return { run: () => done, settle };
  }

  it("holds the form as saving while the work runs, and answers what the work answers", async () => {
    // given
    const user = userEvent.setup();
    const { run, settle } = work();
    render(<HeldForm work={run} />);

    // when
    await user.click(screen.getByRole("button", { name: "Check" }));

    // then
    expect(await screen.findByText("Held")).toBeDefined();
    expect(screen.getByLabelText("Email").hasAttribute("readonly")).toBe(true);
    settle.resolve("3");
    expect(await screen.findByText("3")).toBeDefined();
    expect(screen.queryByText("Held")).toBeNull();
  });

  it("lets the form go when the work fails", async () => {
    // given
    const user = userEvent.setup();
    const { run, settle } = work();
    render(<HeldForm work={run} />);
    await user.click(screen.getByRole("button", { name: "Check" }));
    await screen.findByText("Held");

    // when
    settle.reject();

    // then
    expect(await screen.findByText("failed")).toBeDefined();
    expect(screen.queryByText("Held")).toBeNull();
    expect(screen.getByLabelText("Email").hasAttribute("readonly")).toBe(false);
  });
});
