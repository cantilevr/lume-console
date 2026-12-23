import type { WineResponse } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { aPageOf } from "../../../builders/account";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { aWine, type BuiltWine } from "../../../builders/wine";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, API_URL, refuse } from "@/platform/testing/api";
import type { Person } from "@/platform/testing/render-route";
import { renderRoute } from "@/platform/testing/render-route";

const STORAGE_URL = "http://storage.lume.test/pending/accounts/photo";
const STORED_PHOTO = "http://files.lume.test/accounts/listing/photo.png";

function aPng(bytes = 1024) {
  return new File([new Uint8Array(bytes)], "photo.png", { type: "image/png" });
}

async function openWine(
  wine: Partial<BuiltWine> = {},
  as: Person = anOwner({ products: ["cellar"] }),
) {
  const [account] = as.accounts;
  if (!account) throw new Error("a person in an account");

  const opened = aWine({ version: 4, ...wine });
  const path = `/accounts/${account.id}/cellar/wines/${opened.id}`;
  const user = userEvent.setup({ applyAccept: false });

  api.use(answer("get", path, opened));
  renderRoute(path, { as });
  await screen.findByRole("group", { name: "Photo" });

  return { user, wine: opened, path, accountId: account.id };
}

function fileInput() {
  const input = photoGroup().querySelector<HTMLInputElement>("input[type=file]");
  if (!input) throw new Error("no file input");
  return input;
}

function photoGroup() {
  return screen.getByRole("group", { name: "Photo" });
}

function shownPhoto() {
  return photoGroup().querySelector("img")?.getAttribute("src");
}

type Calls = { prepared: unknown[]; stored: string[]; changed: unknown[] };

function acceptUpload(accountId: string, path: string, changed: WineResponse) {
  const calls: Calls = { prepared: [], stored: [], changed: [] };
  api.use(
    http.post(`${API_URL}${path}/photo/upload`, async ({ request }) => {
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
    http.put(`${API_URL}${path}/photo`, async ({ request }) => {
      calls.changed.push(await request.json());
      return HttpResponse.json(changed);
    }),
    answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([changed])),
  );

  return calls;
}

function held(path: string, body: object, method: "put" | "post" | "get" = "put") {
  const sent: { version?: number }[] = [];
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);

  api.use(
    http[method](`${API_URL}${path}`, async ({ request }) => {
      sent.push(method === "get" ? {} : ((await request.json()) as { version?: number }));
      await released;
      return HttpResponse.json(body);
    }),
  );

  return { sent, release };
}

describe("PhotoField", () => {
  it("shows a bottle and Upload a photo when there's none yet", async () => {
    // when
    await openWine({ photoUrl: null });

    // then
    const group = photoGroup();
    expect(group.querySelector("img")).toBeNull();
    expect(group.querySelector("svg")).not.toBeNull();
    expect(within(group).getByRole("button", { name: "Upload a photo" })).toBeDefined();
    expect(within(group).queryByRole("button", { name: "Remove" })).toBeNull();
    expect(within(group).getByText("PNG, JPEG or WebP, up to 5 MB.")).toBeDefined();
  });

  it("shows the photo, with Change and Remove", async () => {
    // when
    await openWine({ photoUrl: STORED_PHOTO });

    // then
    expect(shownPhoto()).toBe(STORED_PHOTO);
    expect(within(photoGroup()).getByRole("button", { name: "Change" })).toBeDefined();
    expect(within(photoGroup()).getByRole("button", { name: "Remove" })).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows only the photo without the photo's permissions", async () => {
    // when
    await openWine(
      { photoUrl: STORED_PHOTO },
      anOwnerWithout(["cellar:photos:upload", "cellar:photos:change", "cellar:photos:remove"], {
        products: ["cellar"],
      }),
    );

    // then
    expect(shownPhoto()).toBe(STORED_PHOTO);
    expect(within(photoGroup()).queryByRole("button")).toBeNull();
  });

  it("uploads a picked file, changes the photo, says Saved, and shows it in the header", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, photoUrl: STORED_PHOTO, version: 5 });

    // when
    await user.upload(fileInput(), aPng(2048));

    // then
    await waitFor(() => expect(shownPhoto()).toBe(STORED_PHOTO));
    expect(calls).toEqual({
      prepared: [{ contentType: "image/png", size: 2048 }],
      stored: ["image/png"],
      changed: [{ key: "pending/key", version: 4 }],
    });
    expect(within(photoGroup()).getByRole("status").textContent).toBe("Saved");
    const thumbnail = document.querySelector("[data-slot=thumbnail] img");
    expect(thumbnail?.getAttribute("src")).toBe(STORED_PHOTO);
  });

  it("saves the form after a new photo without a conflict", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: null });
    acceptUpload(accountId, path, { ...wine, photoUrl: STORED_PHOTO, version: 5 });
    await user.upload(fileInput(), aPng());
    await waitFor(() => expect(shownPhoto()).toBe(STORED_PHOTO));
    const saved: { version: number }[] = [];
    api.use(
      http.put(`${API_URL}${path}`, async ({ request }) => {
        const change = (await request.json()) as { version: number };
        saved.push(change);
        return HttpResponse.json({ ...wine, photoUrl: STORED_PHOTO, version: 6 });
      }),
    );

    // when
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.version).toBe(5);
  });

  it("waits to save the form until the photo's change has answered, then sends its version", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: null });
    acceptUpload(accountId, path, wine);
    const photo = held(`${path}/photo`, { ...wine, photoUrl: STORED_PHOTO, version: 5 });
    const saves = held(path, { ...wine, photoUrl: STORED_PHOTO, version: 6 });
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.upload(fileInput(), aPng());
    await waitFor(() => expect(photo.sent).toHaveLength(1));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await delay(50);
    expect(saves.sent).toEqual([]);
    photo.release();
    await waitFor(() => expect(saves.sent).toHaveLength(1));
    saves.release();

    // then
    expect(photo.sent[0]?.version).toBe(4);
    expect(saves.sent[0]?.version).toBe(5);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Discard" })).toBeNull());
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("waits to change the photo until the form's save has answered, then sends its version", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, photoUrl: STORED_PHOTO, version: 6 });
    const preparing = held(
      `${path}/photo/upload`,
      {
        url: STORAGE_URL,
        key: "pending/key",
        expiresAt: "2026-12-06T10:10:00Z",
      },
      "post",
    );
    const saves = held(path, { ...wine, region: "Douro Superior", version: 5 });
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.upload(fileInput(), aPng());
    await waitFor(() => expect(preparing.sent).toHaveLength(1));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(saves.sent).toHaveLength(1));
    preparing.release();
    await delay(50);
    expect(calls.changed).toEqual([]);
    saves.release();

    // then
    await waitFor(() => expect(shownPhoto()).toBe(STORED_PHOTO));
    expect(calls.changed).toEqual([{ key: "pending/key", version: 5 }]);
    expect(screen.queryByText(/changed by someone else/)).toBeNull();
  });

  it("waits to save the form until the photo's removal has reloaded the lists, then sends its version", async () => {
    // given
    const owner = anOwner({ products: ["cellar"] });
    const accountId = owner.accounts[0]?.id ?? "";
    const wine = aWine({ version: 4, photoUrl: STORED_PHOTO });
    const winesPath = `/accounts/${accountId}/cellar/wines`;
    const path = `${winesPath}/${wine.id}`;
    const user = userEvent.setup();
    api.use(answer("get", winesPath, aPageOf([wine])), answer("get", path, wine));
    const { router } = renderRoute(winesPath, { as: owner });
    await waitFor(() => expect(screen.getAllByRole("row").length).toBeGreaterThan(1));
    await router.navigate({ to: path as never });
    await screen.findByRole("group", { name: "Photo" });
    const removed = { ...wine, photoUrl: null, version: 5 };
    api.use(answer("delete", `${path}/photo`, removed));
    const lists = held(`/accounts/${accountId}/cellar/wines`, aPageOf([removed]), "get");
    const saves = held(path, { ...removed, version: 6 });
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");
    await user.click(within(photoGroup()).getByRole("button", { name: "Remove" }));
    const dialog = screen.getByRole("alertdialog", { name: "Remove the photo?" });
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(lists.sent.length).toBeGreaterThan(0));
    await waitFor(() =>
      expect(within(dialog).getByRole("button", { name: "Cancel" }).hasAttribute("disabled")).toBe(
        false,
      ),
    );
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    await delay(50);
    expect(saves.sent).toEqual([]);
    lists.release();

    // then
    await waitFor(() => expect(saves.sent).toHaveLength(1));
    saves.release();
    expect(saves.sent[0]?.version).toBe(5);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Discard" })).toBeNull());
  });

  it("shows the picked file dimmed while it uploads, and the buttons wait", async () => {
    // given
    const { user, path } = await openWine({ photoUrl: STORED_PHOTO });
    api.use(
      http.post(`${API_URL}${path}/photo/upload`, async () => {
        await delay("infinite");
        return HttpResponse.json({});
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    await waitFor(() => expect(shownPhoto()).toMatch(/^blob:/));
    expect(
      within(photoGroup()).getByRole("button", { name: "Change" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(
      within(photoGroup()).getByRole("button", { name: "Remove" }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("uploads a file dropped on the photo", async () => {
    // given
    const { wine, path, accountId } = await openWine({ photoUrl: null });
    const calls = acceptUpload(accountId, path, { ...wine, photoUrl: STORED_PHOTO, version: 5 });
    const frame = photoGroup().querySelector("[data-slot=image-frame]");
    if (!frame) throw new Error("no frame");
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { files: [aPng(4096)] } });

    // when
    frame.dispatchEvent(drop);

    // then
    await waitFor(() => expect(shownPhoto()).toBe(STORED_PHOTO));
    expect(calls.prepared).toEqual([{ contentType: "image/png", size: 4096 }]);
  });

  it("names the picked file's size when the API finds it too large", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/photo`, 422, "request.invalid", {
        errors: [{ field: "key", code: "listing.photo.too_large", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPng(Math.round(4.2 * 1_048_576)));

    // then
    expect(await within(photoGroup()).findByText("Up to 5 MB. This file is 4.2 MB.")).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });

  it("says it couldn't upload when the file never reached storage", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/photo`, 422, "request.invalid", {
        errors: [{ field: "key", code: "listing.photo.not_uploaded", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(photoGroup()).findByText("Couldn't upload the photo. Try again."),
    ).toBeDefined();
    expect(within(photoGroup()).queryByText(/Reference/)).toBeNull();
  });

  it("holds the photo's buttons while the form saves", async () => {
    // given
    const { user, path } = await openWine({ photoUrl: STORED_PHOTO });
    api.use(
      http.put(`${API_URL}${path}`, async () => {
        await delay("infinite");
        return HttpResponse.json({});
      }),
    );
    await user.type(screen.getByRole("combobox", { name: "Region" }), " Superior");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() =>
      expect(
        within(photoGroup()).getByRole("button", { name: "Change" }).hasAttribute("disabled"),
      ).toBe(true),
    );
    expect(
      within(photoGroup()).getByRole("button", { name: "Remove" }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("reloads the wine and says so when removing finds it changed elsewhere", async () => {
    // given
    const { user, wine, path } = await openWine({ photoUrl: STORED_PHOTO });
    const other = "http://files.lume.test/accounts/listing/other.png";
    api.use(
      refuse("delete", `${path}/photo`, 409, "conflict.stale"),
      answer("get", path, { ...wine, photoUrl: other, version: 7 }),
    );
    await user.click(within(photoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }),
    );

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    await waitFor(() => expect(shownPhoto()).toBe(other));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(within(photoGroup()).queryByRole("alert")).toBeNull();
  });

  it("refuses a file that isn't PNG, JPEG or WebP before sending it", async () => {
    // given
    const { user } = await openWine({ photoUrl: STORED_PHOTO });

    // when
    await user.upload(fileInput(), new File(["GIF89a"], "photo.gif", { type: "image/gif" }));

    // then
    expect(await within(photoGroup()).findByText("Use a PNG, JPEG or WebP file.")).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });

  it("refuses a file over 5 MB before sending it, naming its size", async () => {
    // given
    const { user } = await openWine({ photoUrl: STORED_PHOTO });

    // when
    await user.upload(fileInput(), aPng(Math.round(7.2 * 1_048_576)));

    // then
    expect(await within(photoGroup()).findByText("Up to 5 MB. This file is 7.2 MB.")).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });

  it("puts the old photo back when the API finds the file isn't an image", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/photo`, 422, "request.invalid", {
        errors: [{ field: "key", code: "listing.photo.wrong_type", params: {} }],
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(await within(photoGroup()).findByText("Use a PNG, JPEG or WebP file.")).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });

  it("says it couldn't upload when storage refuses the file", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    acceptUpload(accountId, path, wine);
    api.use(http.put(STORAGE_URL, () => new HttpResponse(null, { status: 403 })));

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(photoGroup()).findByText("Couldn't upload the photo. Try again."),
    ).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });

  it("shows the reference when the API fails", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/photo`, 503, "server.unavailable", {
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await within(photoGroup()).findByText("Couldn't upload the photo. Try again."),
    ).toBeDefined();
    expect(within(photoGroup()).getByText("4bf92f35")).toBeDefined();
  });

  it("reloads the wine and says so when it changed elsewhere", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: null });
    acceptUpload(accountId, path, wine);
    api.use(
      refuse("put", `${path}/photo`, 409, "conflict.stale"),
      answer("get", path, { ...wine, photoUrl: STORED_PHOTO, version: 7 }),
    );

    // when
    await user.upload(fileInput(), aPng());

    // then
    expect(
      await screen.findByText("This wine was changed by someone else. Check it and try again."),
    ).toBeDefined();
    await waitFor(() => expect(shownPhoto()).toBe(STORED_PHOTO));
    expect(within(photoGroup()).queryByRole("alert")).toBeNull();
  });

  it("shows that the wine was removed when it's gone", async () => {
    // given
    const { user, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    api.use(
      refuse("delete", `${path}/photo`, 404, "cellar.wine.not_found"),
      refuse("get", path, 404, "cellar.wine.not_found"),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([])),
    );
    await user.click(within(photoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog", { name: "Remove the photo?" })).getByRole("button", {
        name: "Remove",
      }),
    );

    // then
    expect(await screen.findByText("This wine was removed.")).toBeDefined();
  });

  it("asks before removing the photo, then removes it, and focus goes to Upload a photo", async () => {
    // given
    const { user, wine, path, accountId } = await openWine({ photoUrl: STORED_PHOTO });
    const removed: string[] = [];
    const answered = { ...wine, photoUrl: null, version: 5 };
    api.use(
      http.delete(`${API_URL}${path}/photo`, ({ request }) => {
        removed.push(new URL(request.url).search);
        return HttpResponse.json(answered);
      }),
      answer("get", `/accounts/${accountId}/cellar/wines`, aPageOf([answered])),
    );
    await user.click(within(photoGroup()).getByRole("button", { name: "Remove" }));
    const dialog = screen.getByRole("alertdialog", { name: "Remove the photo?" });
    expect(within(dialog).getByText("A bottle shows in its place.")).toBeDefined();

    // when
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(removed).toEqual(["?version=4"]);
    expect(photoGroup().querySelector("img")).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Upload a photo" })),
    );
  });

  it("says it couldn't remove the photo, and keeps it", async () => {
    // given
    const { user, path } = await openWine({ photoUrl: STORED_PHOTO });
    api.use(refuse("delete", `${path}/photo`, 500, "server.error"));
    await user.click(within(photoGroup()).getByRole("button", { name: "Remove" }));

    // when
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }),
    );

    // then
    expect(
      await within(photoGroup()).findByText("Couldn't remove the photo. Try again."),
    ).toBeDefined();
    expect(shownPhoto()).toBe(STORED_PHOTO);
  });
});
