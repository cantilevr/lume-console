import { getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { answerWineCounts } from "../../../builders/wine";
import { DetailsSkeleton } from "@/features/account";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function openAsOwner(account: Parameters<typeof anOwner>[0] = {}) {
  const owner = anOwner(account);
  const [opened] = owner.accounts;
  if (!opened) throw new Error("anOwner gives an account");
  const user = userEvent.setup();
  const rendered = renderRoute(`/accounts/${opened.id}/settings/details`, { as: owner });
  await screen.findByLabelText("Name");
  return { ...rendered, user, account: opened };
}

function recordSaves(accountId: string, answer: object) {
  const sent: unknown[] = [];
  api.use(
    http.patch(`${apiUrl}/accounts/${accountId}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(answer);
    }),
  );
  return sent;
}

function acceptLogo(accountId: string, answer: object) {
  const storage = "http://storage.lume.test/pending/upload";
  const sentVersions: unknown[] = [];
  api.use(
    http.post(`${apiUrl}/accounts/${accountId}/logo/upload`, () =>
      HttpResponse.json({ url: storage, key: "pending/key", expiresAt: "2026-12-06T10:10:00Z" }),
    ),
    http.put(storage, () => new HttpResponse(null, { status: 200 })),
    http.put(`${apiUrl}/accounts/${accountId}/logo`, async ({ request }) => {
      sentVersions.push(((await request.json()) as { version: number }).version);
      return HttpResponse.json(answer);
    }),
  );
  return sentVersions;
}

async function uploadALogo(user: ReturnType<typeof userEvent.setup>) {
  const input = document.querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("no file input");
  await user.upload(input, new File([new Uint8Array(8)], "logo.png", { type: "image/png" }));
  await screen.findByText("Saved");
}

describe("Details", () => {
  it("shows an owner the name and the WhatsApp contact, formatted, to change", async () => {
    // when
    await openAsOwner();

    // then
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: "Details" })).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Casa Ferreira");
    expect(screen.getByLabelText<HTMLInputElement>("WhatsApp").value).toBe("+351 912 345 678");
    await waitFor(() => expect(document.title).toBe("Details · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows only the values to someone who may not change them", async () => {
    // given
    const account = anAccount({ permissions: ["account:accounts:view"], whatsapp: null });

    // when
    renderRoute(`/accounts/${account.id}/settings/details`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Details" })).toBeDefined();
    expect(screen.getByText("Not set")).toBeDefined();
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("saves the name and WhatsApp, which then show on the home", async () => {
    // given
    const { user, account, router } = await openAsOwner();
    const sent = recordSaves(account.id, {
      ...account,
      name: "Adega Ferreira",
      whatsapp: "+351934567890",
      version: 2,
    });

    // when
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Adega Ferreira");
    await user.clear(screen.getByLabelText("WhatsApp"));
    await user.type(screen.getByLabelText("WhatsApp"), "+351 934 567 890");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect
      .poll(() => sent)
      .toEqual([{ name: "Adega Ferreira", whatsapp: "+351 934 567 890", version: 1 }]);
    expect(await screen.findByText("Saved")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Details · Adega Ferreira · lume"));
    api.use(answerWineCounts(account.id));
    await router.navigate({ to: "/accounts/$accountId", params: { accountId: account.id } });
    expect(await screen.findByRole("heading", { level: 1, name: "Adega Ferreira" })).toBeDefined();
    expect(screen.getByText("+351 934 567 890")).toBeDefined();
  });

  it("shows the logo's buttons, beside the values, to someone who may change only the logo", async () => {
    // given
    const account = anAccount({
      permissions: ["account:accounts:view", "account:logo:upload", "account:logo:change"],
    });

    // when
    renderRoute(`/accounts/${account.id}/settings/details`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    expect(await screen.findByRole("button", { name: "Upload a logo" })).toBeDefined();
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.getByText("+351 912 345 678")).toBeDefined();
  });

  it("keeps your unsaved edits when the logo changes, and saves them on the logo's version", async () => {
    // given
    const { user, account } = await openAsOwner({ version: 1 });
    acceptLogo(account.id, { ...account, version: 2 });
    const sent = recordSaves(account.id, { ...account, name: "Adega Ferreira", version: 3 });
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Adega Ferreira");

    // when
    await uploadALogo(user);
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ name: "Adega Ferreira", version: 2 }]);
  });

  it("keeps the form's version when the logo was changed from a newer one", async () => {
    // given
    const { user, account, queryClient } = await openAsOwner({ version: 1 });
    queryClient.setQueryData(getGetAccountQueryKey(account.id), { ...account, version: 3 });
    const logoVersions = acceptLogo(account.id, { ...account, version: 4 });
    const sent = recordSaves(account.id, account);
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    await uploadALogo(user);
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(logoVersions).toEqual([3]);
    await expect.poll(() => sent).toEqual([{ name: "Casa Ferreira!", version: 1 }]);
  });

  it("refuses a name over 80 characters before sending it", async () => {
    // given
    const { user, account } = await openAsOwner();
    const sent = recordSaves(account.id, account);

    // when
    await user.type(screen.getByLabelText("Name"), "x".repeat(80));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Up to 80 characters.")).toBeDefined();
    expect(sent).toEqual([]);
  });

  it("shows the API's refusal of the WhatsApp number under it", async () => {
    // given
    const { user, account } = await openAsOwner();
    api.use(
      refuse("patch", `/accounts/${account.id}`, 422, "request.invalid", {
        errors: [{ field: "whatsapp", code: "account.whatsapp.invalid", params: {} }],
      }),
    );

    // when
    await user.clear(screen.getByLabelText("WhatsApp"));
    await user.type(screen.getByLabelText("WhatsApp"), "+999 1234 5678");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    const whatsapp = screen.getByLabelText("WhatsApp");
    expect(
      await screen.findByText("Enter the number in international form, starting with +."),
    ).toBeDefined();
    expect(whatsapp.getAttribute("aria-invalid")).toBe("true");
  });

  it("asks before leaving with unsaved changes", async () => {
    // given
    const { user, router, account } = await openAsOwner();
    await user.type(screen.getByLabelText("Name"), "!");

    // when
    void router.navigate({ to: "/accounts/$accountId", params: { accountId: account.id } });

    // then
    expect(await screen.findByRole("alertdialog", { name: "Discard your changes?" })).toBeDefined();
  });

  it("goes to sign in without asking when your session ends with unsaved changes", async () => {
    // given
    const { user, account, router } = await openAsOwner();
    await user.type(screen.getByLabelText("Name"), "!");
    api.use(
      refuse("patch", `/accounts/${account.id}`, 401, "auth.required"),
      refuse("get", "/identity/me", 401, "auth.required"),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/sign-in"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("shows its editing states in Portuguese", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;
    const user = userEvent.setup();
    const { router } = renderRoute(`/accounts/${account?.id}/settings/details`, {
      as: { ...owner, me: aMe({ language: "pt" }) },
    });
    api.use(refuse("patch", `/accounts/${account?.id}`, 409, "conflict.stale"));
    await user.type(await screen.findByLabelText("Nome"), "!");

    // when
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    // then
    expect(
      await screen.findByText("Isto foi alterado por outra pessoa desde que o abriu."),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Carregar a versão mais recente" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Descartar" })).toBeDefined();
    void router.navigate({ to: "/accounts/$accountId", params: { accountId: account?.id ?? "" } });
    expect(
      await screen.findByRole("alertdialog", { name: "Descartar as alterações?" }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Continuar a editar" })).toBeDefined();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts;

    // when
    renderRoute(`/accounts/${account?.id}/settings/details`, {
      as: { ...owner, me: aMe({ language: "pt" }) },
    });

    // then
    expect(await screen.findByLabelText("Nome")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "Detalhes" })).toBeDefined();
    expect(screen.getByText("Em formato internacional, como +351 912 345 678.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Detalhes · Casa Ferreira · lume"));
  });

  it("has a skeleton of its header, logo and fields", () => {
    // when
    render(<DetailsSkeleton />);

    // then
    expect(document.querySelectorAll("[data-slot=skeleton]")).toHaveLength(8);
  });
});
