import type { AccountResponse } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, apiUrl, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

const storageUrl = "http://storage.lume.test/pending/accounts/upload";
const storedLogo = "http://files.lume.test/accounts/logo.png";

function aPng(bytes = 1024) {
  return new File([new Uint8Array(bytes)], "logo.png", { type: "image/png" });
}

async function openAs(account: AccountResponse, language: "en" | "pt" = "en") {
  const user = userEvent.setup({ applyAccept: false });
  const rendered = renderRoute(`/accounts/${account.id}/settings/details`, {
    as: aPerson({ me: aMe({ language }), accounts: [account] }),
  });
  await screen.findByRole("group", { name: language === "en" ? "Logo" : "Logótipo" });
  return { ...rendered, user };
}

async function openAsOwner(account: Partial<AccountResponse> = {}, language?: "en" | "pt") {
  const [owned] = anOwner({ version: 4, ...account }).accounts;
  if (!owned) throw new Error("anOwner gives an account");
  return { ...(await openAs(owned, language)), account: owned };
}

function fileInput() {
  const input = document.querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("no file input");
  return input;
}

function logoGroup() {
  return screen.getByRole("group", { name: "Logo" });
}

function shownLogo() {
  return logoGroup().querySelector("img")?.getAttribute("src");
}

type Calls = { prepared: unknown[]; stored: string[]; changed: unknown[] };

function acceptUpload(account: AccountResponse, changed: AccountResponse) {
  const calls: Calls = { prepared: [], stored: [], changed: [] };
  api.use(
    http.post(`${apiUrl}/accounts/${account.id}/logo/upload`, async ({ request }) => {
      calls.prepared.push(await request.json());
      return HttpResponse.json({
        url: storageUrl,
        key: "pending/key",
        expiresAt: "2026-12-06T10:10:00Z",
      });
    }),
    http.put(storageUrl, ({ request }) => {
      calls.stored.push(request.headers.get("Content-Type") ?? "");
      return new HttpResponse(null, { status: 200 });
    }),
    http.put(`${apiUrl}/accounts/${account.id}/logo`, async ({ request }) => {
      calls.changed.push(await request.json());
      return HttpResponse.json(changed);
    }),
  );
  return calls;
}

describe("LogoField", () => {
  it("shows the initials and Upload a logo when there's none yet", async () => {
    // when
    await openAsOwner({ logoUrl: null });

    // then
    const group = logoGroup();
    expect(within(group).getByText("CF")).toBeDefined();
    expect(within(group).getByRole("button", { name: "Upload a logo" })).toBeDefined();
    expect(within(group).queryByRole("button", { name: "Remove" })).toBeNull();
    expect(within(group).getByText("PNG, JPEG or WebP, up to 2 MB.")).toBeDefined();
  });

  it("shows the logo, with Change and Remove", async () => {
    // when
    await openAsOwner({ logoUrl: storedLogo });

    // then
    expect(shownLogo()).toBe(storedLogo);
    expect(within(logoGroup()).getByRole("button", { name: "Change" })).toBeDefined();
    expect(within(logoGroup()).getByRole("button", { name: "Remove" })).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows only the logo without the logo's permissions", async () => {
    // given
    const account = anAccount({
      logoUrl: storedLogo,
      permissions: ["account:accounts:view", "account:details:change"],
    });

    // when
    await openAs(account);

    // then
    expect(shownLogo()).toBe(storedLogo);
    expect(within(logoGroup()).queryByRole("button")).toBeNull();
  });

  it("offers Remove alone to someone who may only remove it", async () => {
    // given
    const account = anAccount({
      logoUrl: storedLogo,
      permissions: ["account:accounts:view", "account:logo:remove"],
    });

    // when
    await openAs(account);

    // then
    expect(within(logoGroup()).getByRole("button", { name: "Remove" })).toBeDefined();
    expect(within(logoGroup()).queryByRole("button", { name: "Change" })).toBeNull();
  });

  it("uploads a picked file, changes the logo, and says Saved", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: null });
    const calls = acceptUpload(account, { ...account, logoUrl: storedLogo, version: 5 });

    // when
    await user.upload(fileInput(), aPng(2048));

    // then
    await waitFor(() => expect(shownLogo()).toBe(storedLogo));
    expect(calls).toEqual({
      prepared: [{ contentType: "image/png", size: 2048 }],
      stored: ["image/png"],
      changed: [{ key: "pending/key", version: 4 }],
    });
    expect(within(logoGroup()).getByRole("status").textContent).toBe("Saved");
    expect(within(logoGroup()).getByRole("button", { name: "Change" })).toBeDefined();
  });

  it("shows the picked file dimmed while it uploads, and the buttons wait", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    api.use(
      http.post(`${apiUrl}/accounts/${account.id}/logo/upload`, async () => {
        await delay("infinite");
        return HttpResponse.json({});
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    await waitFor(() => expect(shownLogo()).toMatch(/^blob:/));
    expect(
      within(logoGroup()).getByRole("button", { name: "Change" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(
      within(logoGroup()).getByRole("button", { name: "Remove" }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("uploads a file dropped on the logo", async () => {
    // given
    const { account } = await openAsOwner({ logoUrl: null });
    const calls = acceptUpload(account, { ...account, logoUrl: storedLogo, version: 5 });
    const frame = logoGroup().querySelector("[data-slot=image-frame]");
    if (!frame) throw new Error("no frame");

    // when
    frame.dispatchEvent(droppedFiles([aPng(), aPng(4096)]));

    // then
    await waitFor(() => expect(shownLogo()).toBe(storedLogo));
    expect(calls.prepared).toEqual([{ contentType: "image/png", size: 1024 }]);
  });

  it("refuses a file that isn't PNG, JPEG or WebP before sending it", async () => {
    // given
    const { user } = await openAsOwner({ logoUrl: storedLogo });

    // when
    await user.upload(fileInput(), new File(["GIF89a"], "logo.gif", { type: "image/gif" }));

    // then
    expect(await within(logoGroup()).findByText("Use a PNG, JPEG or WebP file.")).toBeDefined();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("refuses a file over 2 MB before sending it, naming its size", async () => {
    // given
    const { user } = await openAsOwner({ logoUrl: storedLogo });

    // when
    await user.upload(fileInput(), aPng(Math.round(3.4 * 1_048_576)));

    // then
    expect(await within(logoGroup()).findByText("Up to 2 MB. This file is 3.4 MB.")).toBeDefined();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("accepts a file of exactly 2 MB", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: null });
    const calls = acceptUpload(account, { ...account, logoUrl: storedLogo, version: 5 });

    // when
    await user.upload(fileInput(), aPng(2_097_152));

    // then
    await waitFor(() => expect(calls.changed).toHaveLength(1));
  });

  it("names the size in Portuguese", async () => {
    // given
    const { user } = await openAsOwner({ logoUrl: storedLogo }, "pt");

    // when
    await user.upload(fileInput(), aPng(Math.round(3.4 * 1_048_576)));

    // then
    expect(await screen.findByText("Até 2 MB. Este ficheiro tem 3,4 MB.")).toBeDefined();
  });

  it("puts the old logo back when the API finds the file isn't an image", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    acceptUpload(account, account);
    api.use(
      refuse("put", `/accounts/${account.id}/logo`, 422, "request.invalid", {
        errors: [{ field: "key", code: "account.logo.wrong_type", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(await within(logoGroup()).findByText("Use a PNG, JPEG or WebP file.")).toBeDefined();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("says it couldn't upload when the file never reached storage", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    acceptUpload(account, account);
    api.use(
      refuse("put", `/accounts/${account.id}/logo`, 422, "request.invalid", {
        errors: [{ field: "key", code: "account.logo.not_uploaded", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(logoGroup()).findByText("Couldn't upload the logo. Try again."),
    ).toBeDefined();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("says it couldn't upload when storage refuses the file", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    acceptUpload(account, account);
    api.use(http.put(storageUrl, () => new HttpResponse(null, { status: 403 })));

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(logoGroup()).findByText("Couldn't upload the logo. Try again."),
    ).toBeDefined();
    expect(within(logoGroup()).queryByText(/Reference/)).toBeNull();
  });

  it("says it couldn't upload when the API doesn't answer", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    api.use(noAnswer("post", `/accounts/${account.id}/logo/upload`));

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(logoGroup()).findByText("Couldn't upload the logo. Try again."),
    ).toBeDefined();
  });

  it("shows the reference when the API fails", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    acceptUpload(account, account);
    api.use(
      refuse("put", `/accounts/${account.id}/logo`, 503, "server.unavailable", {
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(logoGroup()).findByText("Couldn't upload the logo. Try again."),
    ).toBeDefined();
    expect(within(logoGroup()).getByText("4bf92f35")).toBeDefined();
  });

  it("shows nothing under the logo when your access changed", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    api.use(refuse("post", `/accounts/${account.id}/logo/upload`, 403, "access.denied"));

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(await screen.findByText("You can no longer do this.")).toBeDefined();
    expect(within(logoGroup()).getByText("PNG, JPEG or WebP, up to 2 MB.")).toBeDefined();
  });

  it("says the account changed elsewhere, and loads the latest logo", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: null });
    acceptUpload(account, account);
    api.use(refuse("put", `/accounts/${account.id}/logo`, 409, "conflict.stale"));
    await user.upload(fileInput(), aPng());
    await within(logoGroup()).findByText("This was changed by someone else since you opened it.");
    api.use(
      answer("get", `/accounts/${account.id}`, { ...account, logoUrl: storedLogo, version: 6 }),
    );

    // when
    await user.click(screen.getByRole("button", { name: "Load the latest" }));

    // then
    await waitFor(() => expect(shownLogo()).toBe(storedLogo));
    expect(screen.queryByText("This was changed by someone else since you opened it.")).toBeNull();
  });

  it("asks before removing the logo, then removes it", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    const removed: string[] = [];
    api.use(
      http.delete(`${apiUrl}/accounts/${account.id}/logo`, ({ request }) => {
        removed.push(new URL(request.url).search);
        return HttpResponse.json({ ...account, logoUrl: null, version: 5 });
      }),
    );
    await user.click(within(logoGroup()).getByRole("button", { name: "Remove" }));

    // when
    const dialog = screen.getByRole("alertdialog", { name: "Remove the logo?" });
    expect(
      within(dialog).getByText("The account's initials are shown in its place."),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(removed).toEqual(["?version=4"]);
    expect(within(logoGroup()).getByText("CF")).toBeDefined();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Upload a logo" })),
    );
  });

  it("keeps the logo when you cancel removing it", async () => {
    // given
    const { user } = await openAsOwner({ logoUrl: storedLogo });
    await user.click(within(logoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    // then
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("holds the dialog's Remove while it removes", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    api.use(
      http.delete(`${apiUrl}/accounts/${account.id}/logo`, async () => {
        await delay("infinite");
        return HttpResponse.json({});
      }),
    );
    await user.click(within(logoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }),
    );

    // then
    const confirm = within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" });
    await waitFor(() => expect(confirm.hasAttribute("disabled")).toBe(true));
    expect(confirm.getAttribute("aria-busy")).toBe("true");
  });

  it("says it couldn't remove the logo, with the reference, and keeps it", async () => {
    // given
    const { user, account } = await openAsOwner({ logoUrl: storedLogo });
    api.use(
      refuse("delete", `/accounts/${account.id}/logo`, 500, "server.error", {
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      }),
    );
    await user.click(within(logoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }),
    );

    // then
    expect(
      await within(logoGroup()).findByText("Couldn't remove the logo. Try again."),
    ).toBeDefined();
    expect(within(logoGroup()).getByText("4bf92f35")).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(shownLogo()).toBe(storedLogo);
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    await openAsOwner({ logoUrl: storedLogo }, "pt");

    // then
    const group = screen.getByRole("group", { name: "Logótipo" });
    expect(within(group).getByRole("button", { name: "Alterar" })).toBeDefined();
    expect(within(group).getByRole("button", { name: "Remover" })).toBeDefined();
    expect(within(group).getByText("PNG, JPEG ou WebP, até 2 MB.")).toBeDefined();
  });
});

function droppedFiles(files: File[]) {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files } });
  return event;
}
