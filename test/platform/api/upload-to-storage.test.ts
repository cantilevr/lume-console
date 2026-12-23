import { LumeApiError } from "@cantilevr/lume-api-client";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { uploadToStorage } from "@/platform/api/upload-to-storage";
import { api } from "@/platform/testing/api";

const UPLOAD_URL = "http://storage.lume.test/pending/accounts/x?signature=y";

describe("uploadToStorage", () => {
  it("puts the file at the URL, with its type", async () => {
    // given
    const received: { type: string | null; size: number }[] = [];
    api.use(
      http.put(UPLOAD_URL, async ({ request }) => {
        received.push({
          type: request.headers.get("Content-Type"),
          size: (await request.arrayBuffer()).byteLength,
        });
        return new HttpResponse(null, { status: 200 });
      }),
    );

    // when
    await uploadToStorage(
      UPLOAD_URL,
      new File([new Uint8Array(12)], "logo.png", { type: "image/png" }),
    );

    // then
    expect(received).toEqual([{ type: "image/png", size: 12 }]);
  });

  it.each([
    ["refuses it", () => new HttpResponse(null, { status: 403 })],
    ["doesn't answer", () => HttpResponse.error()],
  ])("fails as no answer when storage %s", async (_, reply) => {
    // given
    api.use(http.put(UPLOAD_URL, reply));

    // when
    const failure = uploadToStorage(UPLOAD_URL, new File(["x"], "logo.png", { type: "image/png" }));

    // then
    await expect(failure).rejects.toBeInstanceOf(LumeApiError);
    await expect(failure).rejects.toMatchObject({
      status: null,
      code: "client.api.unreachable",
      traceId: null,
    });
  });

  it.each([
    ["60 seconds by default", undefined, 60_000],
    ["the time it's given", 120_000, 120_000],
  ])("gives up after %s", async (_, given, expected) => {
    // given
    const timeout = vi.spyOn(AbortSignal, "timeout");
    api.use(http.put(UPLOAD_URL, () => new HttpResponse(null, { status: 200 })));

    // when
    await uploadToStorage(
      UPLOAD_URL,
      new File(["x"], "sheet.pdf", { type: "application/pdf" }),
      given,
    );

    // then
    expect(timeout).toHaveBeenCalledWith(expected);
  });
});
