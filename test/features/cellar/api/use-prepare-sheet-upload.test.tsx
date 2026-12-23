import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  acceptedSheetTypes,
  checkedSheet,
  usePrepareSheetUpload,
} from "@/features/cellar/api/use-prepare-sheet-upload";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL } from "@/platform/testing/api";

function renderPrepare(accountId: string, wineId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => usePrepareSheetUpload(accountId, wineId), { wrapper }).result;
}

function aFile(type: string, bytes: number) {
  return new File([new Uint8Array(bytes)], "sheet", { type });
}

describe("usePrepareSheetUpload", () => {
  it("names its permission", () => {
    // when
    const result = renderPrepare(crypto.randomUUID(), crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("cellar:sheets:upload");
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
        `${API_URL}/accounts/${accountId}/cellar/wines/${wineId}/sheet/upload`,
        async ({ request }) => {
          sent.push(await request.json());
          return HttpResponse.json(upload);
        },
      ),
    );
    const result = renderPrepare(accountId, wineId);

    // when
    const answered = await act(() =>
      result.current.run({ contentType: "application/pdf", size: 10 }),
    );

    // then
    expect(sent).toEqual([{ contentType: "application/pdf", size: 10 }]);
    expect(answered).toEqual({ url: upload.url, key: upload.key });
  });
});

describe("checkedSheet", () => {
  it("accepts a PDF up to 10 MB", () => {
    // when
    const checked = checkedSheet(aFile("application/pdf", 10_485_760));

    // then
    expect(checked).toEqual({
      upload: { contentType: "application/pdf", size: 10_485_760 },
      refusal: null,
    });
  });

  it.each([["image/png"], [""]])("refuses the type %j", (type) => {
    // when
    const checked = checkedSheet(aFile(type, 10));

    // then
    expect(checked.refusal).toBe("cellar.sheet.wrong_type");
  });

  it("refuses a file over 10 MB", () => {
    // when
    const checked = checkedSheet(aFile("application/pdf", 10_485_761));

    // then
    expect(checked.refusal).toBe("cellar.sheet.too_large");
  });

  it("names the types a file picker accepts", () => {
    // then
    expect(acceptedSheetTypes).toBe("application/pdf");
  });
});
