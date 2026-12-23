import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  acceptedLogoTypes,
  checkedLogo,
  usePrepareLogoUpload,
} from "@/features/account/api/use-prepare-logo-upload";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL } from "@/platform/testing/api";

function renderPrepare(accountId: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePrepareLogoUpload(accountId), { wrapper }).result;
}

function aFile(type: string, bytes: number) {
  return new File([new Uint8Array(bytes)], "logo", { type });
}

describe("usePrepareLogoUpload", () => {
  it("names its permission", () => {
    // when
    const result = renderPrepare(crypto.randomUUID());

    // then
    expect(result.current.permission).toBe("account:logo:upload");
  });

  it("asks for an upload of the file's type and size, and gives back where to upload it", async () => {
    // given
    const accountId = crypto.randomUUID();
    const sent: unknown[] = [];
    const upload = {
      url: "http://storage.lume.test/x",
      key: "pending/x",
      expiresAt: "2026-12-06T10:10:00Z",
    };
    api.use(
      http.post(`${API_URL}/accounts/${accountId}/logo/upload`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(upload);
      }),
    );
    const result = renderPrepare(accountId);

    // when
    const answered = await act(() => result.current.run({ contentType: "image/webp", size: 10 }));

    // then
    expect(sent).toEqual([{ contentType: "image/webp", size: 10 }]);
    expect(answered).toEqual({ url: upload.url, key: upload.key });
  });
});

describe("checkedLogo", () => {
  it.each(["image/png", "image/jpeg", "image/webp"])("accepts %s", (type) => {
    // when
    const checked = checkedLogo(aFile(type, 2_097_152));

    // then
    expect(checked).toEqual({ upload: { contentType: type, size: 2_097_152 }, refusal: null });
  });

  it.each([["image/gif"], [""]])("refuses the type %j", (type) => {
    // when
    const checked = checkedLogo(aFile(type, 10));

    // then
    expect(checked.refusal).toBe("account.logo.wrong_type");
  });

  it("refuses a file over 2 MB", () => {
    // when
    const checked = checkedLogo(aFile("image/png", 2_097_153));

    // then
    expect(checked.refusal).toBe("account.logo.too_large");
  });

  it("names the types a file picker accepts", () => {
    // then
    expect(acceptedLogoTypes).toBe("image/png,image/jpeg,image/webp");
  });
});
