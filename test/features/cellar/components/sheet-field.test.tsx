import type { Permission, WineResponse } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { aPageOf } from "../../../builders/account";
import { aMe } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { aWine, type BuiltWine } from "../../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, answerOnRelease, api, API_URL, refuse } from "@/platform/testing/api";
import type { Person } from "@/platform/testing/render-route";
import { renderRoute } from "@/platform/testing/render-route";

const STORAGE_URL = "http://storage.lume.test/pending/accounts/sheet";
const STORED_SHEET = "http://files.lume.test/accounts/cellar/sheet.pdf";

const sheetPermissions: Permission[] = [
  "cellar:sheets:upload",
  "cellar:sheets:change",
  "cellar:sheets:remove",
];

function aPdf(bytes = 1024) {
  return new File([new Uint8Array(bytes)], "ficha.pdf", { type: "application/pdf" });
}

async function openWine(
  wine: Partial<BuiltWine> = {},
  as: Person = anOwner({ products: ["cellar"] }),
  legend = "Technical sheet",
) {
  const [account] = as.accounts;
  if (!account) throw new Error("a person in an account");

  const opened = aWine({ version: 4, ...wine });
  const path = `/accounts/${account.id}/cellar/wines/${opened.id}`;
  const user = userEvent.setup({ applyAccept: false });

  api.use(answer("get", path, opened));
  renderRoute(path, { as });
  await screen.findByRole("group", { name: legend });

  return { user, wine: opened, path, accountId: account.id };
}

function sheetGroup(legend = "Technical sheet") {
  return screen.getByRole("group", { name: legend });
}

function fileInput() {
  const input = sheetGroup().querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("no file input");
  return input;
}

function sheetLink() {
  return within(sheetGroup()).queryByRole("link", { name: "Technical sheet" });
}

function button(name: string) {
  return within(sheetGroup()).getByRole("button", { name });
}

type Calls = { prepared: unknown[]; stored: string[]; changed: unknown[] };

function acceptUpload(accountId: string, path: string, changed: WineResponse) {
  const calls: Calls = { prepared: [], stored: [], changed: [] };
  api.use(
    http.post(`${API_URL}${path}/sheet/upload`, async ({ request }) => {
      calls.prepared.push(await request.json());
      return HttpResponse.json({
        url: STORAGE_URL,
        key: "pending/key",
        expiresAt: "2026-12-06T10:10:00Z",
      });
    }),
    http.put(STORAGE_URL, ({ request }) => {
      calls.stored.push(request.headers.get("Content-Type") ?? "");
      return new HttpResponse(null, { status: 200 });
    }),
    http.put(`${API_URL}${path}/sheet`, async ({ request }) => {
      calls.changed.push(await request.json());
      return HttpResponse.json(changed);
    }),
    answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([changed])),
  );

  return calls;
}

async function confirmRemoving(user: ReturnType<typeof userEvent.setup>) {
  await user.click(button("Remove"));
  const dialog = screen.getByRole("alertdialog", { name: "Remove the technical sheet?" });
  await user.click(within(dialog).getByRole("button", { name: "Remove" }));
}

function held(path: string, body: object, method: "put" | "post" = "put") {
  const sent: { version?: number }[] = [];
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);

  api.use(
    http[method](`${API_URL}${path}`, async ({ request }) => {
      sent.push((await request.json()) as { version?: number });
      await released;
      return HttpResponse.json(body);
    }),
  );

  return { sent, release };
}

describe("SheetField", () => {
  it("offers to upload a technical sheet when there's none yet", async () => {
    // when
    await openWine({ sheetUrl: null });

    // then
    expect(button("Upload a technical sheet")).toBeDefined();
    expect(sheetLink()).toBeNull();
    expect(within(sheetGroup()).queryByRole("button", { name: "Remove" })).toBeNull();
    expect(within(sheetGroup()).getByText("A PDF, up to 10 MB.")).toBeDefined();
  });

  it("shows the sheet as a row that opens it in a new tab, with Change and Remove", async () => {
    // when
    await openWine({ sheetUrl: STORED_SHEET });

    // then
    const link = sheetLink();
    expect(link?.getAttribute("href")).toBe(STORED_SHEET);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(within(sheetGroup()).getByText("PDF")).toBeDefined();
    expect(button("Change")).toBeDefined();
    expect(button("Remove")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows it in Portuguese", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const inPortuguese = { ...owner, me: aMe({ language: "pt" }) };

    // when
    await openWine({ sheetUrl: null }, inPortuguese, "Ficha técnica");

    // then
    const group = sheetGroup("Ficha técnica");
    expect(within(group).getByRole("button", { name: "Carregar ficha técnica" })).toBeDefined();
    expect(within(group).getByText("Um PDF, até 10 MB.")).toBeDefined();
  });

  it.each([
    ["the row, without Change or Remove", STORED_SHEET],
    ["Not set", null],
  ])("shows %s without the sheet's permissions", async (_, sheetUrl: string | null) => {
    // when
    await openWine({ sheetUrl }, anOwnerWithout(sheetPermissions, { products: ["cellar"] }));

    // then
    expect(within(sheetGroup()).queryByRole("button")).toBeNull();
    expect(within(sheetGroup()).queryByText("A PDF, up to 10 MB.")).toBeNull();
    if (sheetUrl) expect(sheetLink()?.getAttribute("href")).toBe(sheetUrl);
    else expect(within(sheetGroup()).getByText("Not set")).toBeDefined();
  });

  it.each([
    ["the row", STORED_SHEET],
    ["Not set", null],
  ])("shows %s, without its hint, on a wine read only", async (_, sheetUrl: string | null) => {
    // when
    await openWine({ sheetUrl }, anOwnerWithout(["cellar:wines:change"], { products: ["cellar"] }));

    // then
    expect(within(sheetGroup()).queryByRole("button")).toBeNull();
    expect(within(sheetGroup()).queryByText("A PDF, up to 10 MB.")).toBeNull();
    if (sheetUrl) expect(sheetLink()?.getAttribute("href")).toBe(sheetUrl);
    else expect(within(sheetGroup()).getByText("Not set")).toBeDefined();
  });

  it("uploads a picked PDF, giving up after 120 seconds, changes the sheet, and says Saved", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, sheetUrl: STORED_SHEET, version: 5 });
    const timeout = vi.spyOn(AbortSignal, "timeout");

    // when
    await user.upload(fileInput(), aPdf(2048));

    // then
    await waitFor(() => expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET));
    expect(calls).toEqual({
      prepared: [{ contentType: "application/pdf", size: 2048 }],
      stored: ["application/pdf"],
      changed: [{ key: "pending/key", version: 4 }],
    });
    expect(within(sheetGroup()).getByRole("status").textContent).toBe("Saved");
    expect(timeout).toHaveBeenCalledWith(120_000);
  });

  it("saves the form after a new sheet without a conflict", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: null });
    acceptUpload(accountId, path, { ...wine, sheetUrl: STORED_SHEET, version: 5 });
    await user.upload(fileInput(), aPdf());
    await waitFor(() => expect(sheetLink()).not.toBeNull());
    const saved: { version: number }[] = [];
    api.use(
      http.put(`${API_URL}${path}`, async ({ request }) => {
        saved.push((await request.json()) as { version: number });
        return HttpResponse.json({ ...wine, sheetUrl: STORED_SHEET, version: 6 });
      }),
    );

    // when
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.version).toBe(5);
  });

  it.each([
    ["a new sheet", null],
    ["a change", STORED_SHEET],
  ])("shows the row uploading, with a spinner, for %s", async (_, sheetUrl: string | null) => {
    // given
    const { user, path } = await openWine({ sheetUrl });
    api.use(answerOnRelease("post", `${path}/sheet/upload`, {}).handler);

    // when
    await user.upload(fileInput(), aPdf());

    // then
    expect(await within(sheetGroup()).findByText("Uploading")).toBeDefined();
    expect(sheetGroup().querySelector("[data-slot=spinner]")).not.toBeNull();
    expect(within(sheetGroup()).queryByRole("button")).toBeNull();
  });

  it("uploads a PDF dropped on the field", async () => {
    // given
    const { wine, path, accountId } = await openWine({ sheetUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, sheetUrl: STORED_SHEET, version: 5 });
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { files: [aPdf(4096)] } });

    // when
    sheetGroup().dispatchEvent(drop);

    // then
    await waitFor(() => expect(sheetLink()).not.toBeNull());
    expect(calls.prepared).toEqual([{ contentType: "application/pdf", size: 4096 }]);
  });

  it("holds the sheet's buttons, and takes no drop, while the form saves", async () => {
    // given
    const { user, wine, path } = await openWine({ sheetUrl: STORED_SHEET });
    const prepared: unknown[] = [];
    const saves = answerOnRelease("put", path, { ...wine, version: 5 });
    api.use(
      saves.handler,
      http.post(`${API_URL}${path}/sheet/upload`, () => {
        prepared.push({});
        return HttpResponse.json({});
      }),
    );
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(button("Change").hasAttribute("disabled")).toBe(true));
    expect(button("Remove").hasAttribute("disabled")).toBe(true);
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { files: [aPdf()] } });
    sheetGroup().dispatchEvent(drop);
    saves.release();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Discard" })).toBeNull());
    expect(prepared).toEqual([]);
    expect(within(sheetGroup()).queryByText("Uploading")).toBeNull();
  });

  it("refuses a file that isn't a PDF before sending it, and the old sheet stays", async () => {
    // given
    const { user } = await openWine({ sheetUrl: STORED_SHEET });

    // when
    await user.upload(fileInput(), new File(["x"], "ficha.docx", { type: "application/msword" }));

    // then
    expect(await within(sheetGroup()).findByText("Use a PDF file.")).toBeDefined();
    expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET);
    expect(sheetGroup().querySelector("[data-slot=file-row][data-invalid]")).not.toBeNull();
  });

  it("refuses a file over 10 MB before sending it, naming its size", async () => {
    // given
    const { user } = await openWine({ sheetUrl: null });

    // when
    await user.upload(fileInput(), aPdf(Math.round(12.75 * 1_048_576)));

    // then
    expect(
      await within(sheetGroup()).findByText("Up to 10 MB. This file is 12.8 MB."),
    ).toBeDefined();
  });

  it("names the picked file's size when the API finds it too large", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/sheet`, 422, "request.invalid", {
        errors: [{ field: "key", code: "cellar.sheet.too_large", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPdf(Math.round(9.4 * 1_048_576)));

    // then
    expect(
      await within(sheetGroup()).findByText("Up to 10 MB. This file is 9.4 MB."),
    ).toBeDefined();
    expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET);
  });

  it("says it couldn't upload when the file never reached storage", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/sheet`, 422, "request.invalid", {
        errors: [{ field: "key", code: "cellar.sheet.not_uploaded", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPdf());

    // then
    expect(
      await within(sheetGroup()).findByText("Couldn't upload the technical sheet. Try again."),
    ).toBeDefined();
    expect(within(sheetGroup()).queryByText(/Reference/)).toBeNull();
  });

  it("keeps the old sheet, with the sentence and the reference, when the API fails", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/sheet`, 503, "server.unavailable", {
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      }),
    );

    // when
    await user.upload(fileInput(), aPdf());

    // then
    expect(
      await within(sheetGroup()).findByText("Couldn't upload the technical sheet. Try again."),
    ).toBeDefined();
    expect(within(sheetGroup()).getByText("4bf92f35")).toBeDefined();
    expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET);
  });

  it("reloads the wine and says so when an upload finds it changed elsewhere", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: null });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/sheet`, 409, "conflict.stale"),
      answer("get", path, { ...wine, sheetUrl: STORED_SHEET, version: 7 }),
    );

    // when
    await user.upload(fileInput(), aPdf());

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    await waitFor(() => expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET));
    expect(within(sheetGroup()).queryByText(/Try again/)).toBeNull();
  });

  it("reloads the wine and says so when removing finds it changed elsewhere", async () => {
    // given
    const { user, wine, path } = await openWine({ sheetUrl: STORED_SHEET });
    const other = "http://files.lume.test/accounts/cellar/other.pdf";
    api.use(
      refuse("delete", `${path}/sheet`, 409, "conflict.stale"),
      answer("get", path, { ...wine, sheetUrl: other, version: 7 }),
    );

    // when
    await confirmRemoving(user);

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    await waitFor(() => expect(sheetLink()?.getAttribute("href")).toBe(other));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks before removing the sheet, then removes it, and focus goes to Upload", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    const removed: string[] = [];
    const answered = { ...wine, sheetUrl: null, version: 5 };
    api.use(
      http.delete(`${API_URL}${path}/sheet`, ({ request }) => {
        removed.push(new URL(request.url).search);
        return HttpResponse.json(answered);
      }),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([answered])),
    );
    await user.click(button("Remove"));
    const dialog = screen.getByRole("alertdialog", { name: "Remove the technical sheet?" });
    expect(within(dialog).getByText("Buyers won't see it on the shared link.")).toBeDefined();

    // when
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(removed).toEqual(["?version=4"]);
    expect(sheetLink()).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(button("Upload a technical sheet")));
  });

  it("says it couldn't remove the sheet, under the row, and keeps it", async () => {
    // given
    const { user, path } = await openWine({ sheetUrl: STORED_SHEET });
    api.use(refuse("delete", `${path}/sheet`, 500, "server.error"));

    // when
    await confirmRemoving(user);

    // then
    expect(
      await within(sheetGroup()).findByText("Couldn't remove the technical sheet. Try again."),
    ).toBeDefined();
    expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET);
  });

  it("moves focus to the field when Change, which had it, gives way to the spinner", async () => {
    // given
    const { user, path } = await openWine({ sheetUrl: STORED_SHEET });
    api.use(answerOnRelease("post", `${path}/sheet/upload`, {}).handler);
    button("Change").focus();

    // when
    await user.upload(fileInput(), aPdf());

    // then
    await within(sheetGroup()).findByText("Uploading");
    expect(document.activeElement).toBe(sheetGroup());
  });

  it("waits to save the form until the sheet's change has answered, then sends its version", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: null });
    acceptUpload(accountId, path, wine);
    const sheet = held(`${path}/sheet`, { ...wine, sheetUrl: STORED_SHEET, version: 5 });
    const saves = held(path, { ...wine, sheetUrl: STORED_SHEET, version: 6 });
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.upload(fileInput(), aPdf());
    await waitFor(() => expect(sheet.sent).toHaveLength(1));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(saves.sent).toEqual([]);
    sheet.release();
    await waitFor(() => expect(saves.sent).toHaveLength(1));
    saves.release();

    // then
    expect(sheet.sent[0]?.version).toBe(4);
    expect(saves.sent[0]?.version).toBe(5);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Discard" })).toBeNull());
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("waits to change the sheet until the form's save has answered, then sends its version", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, sheetUrl: STORED_SHEET, version: 6 });
    const preparing = held(
      `${path}/sheet/upload`,
      { url: STORAGE_URL, key: "pending/key", expiresAt: "2026-12-06T10:10:00Z" },
      "post",
    );
    const saves = held(path, { ...wine, region: "Douro Superior", version: 5 });
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.upload(fileInput(), aPdf());
    await waitFor(() => expect(preparing.sent).toHaveLength(1));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saves.sent).toHaveLength(1));
    preparing.release();
    await waitFor(() => expect(calls.stored).toHaveLength(1));
    expect(calls.changed).toEqual([]);
    saves.release();

    // then
    await waitFor(() => expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET));
    expect(calls.changed).toEqual([{ key: "pending/key", version: 5 }]);
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("says it couldn't upload when storage refuses the file, and the old sheet stays", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    acceptUpload(accountId, path, wine);
    api.use(http.put(STORAGE_URL, () => new HttpResponse(null, { status: 403 })));

    // when
    await user.upload(fileInput(), aPdf());

    // then
    expect(
      await within(sheetGroup()).findByText("Couldn't upload the technical sheet. Try again."),
    ).toBeDefined();
    expect(sheetLink()?.getAttribute("href")).toBe(STORED_SHEET);
  });

  it("shows that the wine was removed when it's gone", async () => {
    // given
    const { user, path, accountId } = await openWine({ sheetUrl: STORED_SHEET });
    api.use(
      refuse("delete", `${path}/sheet`, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])),
    );

    // when
    await confirmRemoving(user);

    // then
    expect(await screen.findByText("This wine was removed.")).toBeDefined();
  });
});
