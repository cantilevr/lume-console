import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  acceptedPhotoTypes,
  checkedPhoto,
  usePreparePhotoUpload,
} from "@/features/cellar/api/use-prepare-photo-upload";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL } from "@/platform/testing/api";

function renderPrepare(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => usePreparePhotoUpload(accountId, wineId), { wrapper }).result;
}

function aFile(type: string, bytes: number) {
  return new File([new Uint8Array(bytes)], "photo", { type });
}

describe("usePreparePhotoUpload", () => {
  it("names its permission", () => {
    // when
    const result = renderPrepare(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:photos:upload");
  });

  it("asks for an upload of the file's type and size, for the wine, and gives where to upload it", async () => {
    // given
    const accountId = crypto.randomUUID();
    const wineId = crypto.randomUUID();
    const sent: unknown[] = [];
    const upload = {
      url: "http://storage.lume.test/x",
      key: "pending/x",
      expiresAt: "2026-12-06T10:10:00Z",
    };
    api.use(
      http.post(
        `${API_URL}/accounts/${accountId}/cellar/wines/${wineId}/photo/upload`,
        async ({ request }) => {
          sent.push(await request.json());
          return HttpResponse.json(upload);
        },
      ),
    );
    const result = renderPrepare(accountId, wineId);

    // when
    const answered = await act(() => result.current.run({ contentType: "image/webp", size: 10 }));

    // then
    expect(sent).toEqual([{ contentType: "image/webp", size: 10 }]);
    expect(answered).toEqual({ url: upload.url, key: upload.key });
  });
});

describe("checkedPhoto", () => {
  it.each(["image/png", "image/jpeg", "image/webp"])("accepts %s", (type) => {
    // when
    const checked = checkedPhoto(aFile(type, 5_242_880));

    // then
    expect(checked).toEqual({ upload: { contentType: type, size: 5_242_880 }, refusal: null });
  });

  it.each([["image/gif"], [""]])("refuses the type %j", (type) => {
    // when
    const checked = checkedPhoto(aFile(type, 10));

    // then
    expect(checked.refusal).toBe("listing.photo.wrong_type");
  });

  it("refuses a file over 5 MB", () => {
    // when
    const checked = checkedPhoto(aFile("image/png", 5_242_881));

    // then
    expect(checked.refusal).toBe("listing.photo.too_large");
  });

  it("names the types a file picker accepts", () => {
    // then
    expect(acceptedPhotoTypes).toBe("image/png,image/jpeg,image/webp");
  });
});
