import { LumeApiError } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { useWineLanguages } from "@/features/cellar/api/use-wine-languages";
import { accountQuery } from "@/platform/access/account-query";
import { makeQueryClient } from "@/platform/api/query-client";
import type { Language } from "@/platform/i18n/language";
import { answer, api } from "@/platform/testing/api";

function renderLanguages(languages: Language[]) {
  const account = anAccount({ languages });
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  queryClient.setQueryData(accountQuery(account.id).queryKey, account);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(() => useWineLanguages(account.id), { wrapper });

  return { result, queryClient, account };
}

function languageUnused(language: Language) {
  return new LumeApiError({
    status: 422,
    code: "request.invalid",
    params: {},
    fields: [{ field: `name.${language}`, code: "listing.language.unused", params: { language } }],
    traceId: null,
  });
}

describe("useWineLanguages", () => {
  it("loads the account again when a language it no longer has is refused", async () => {
    // given
    const { result, queryClient, account } = renderLanguages(["pt", "en"]);
    api.use(answer("get", `/accounts/${account.id}`, { ...account, languages: ["pt"] }));

    // when
    await act(() => result.current.afterRefusal(languageUnused("en")));

    // then
    expect(queryClient.getQueryData(accountQuery(account.id).queryKey)?.languages).toEqual(["pt"]);
  });

  it("leaves any other refusal as it is", async () => {
    // given
    const { result } = renderLanguages(["pt"]);
    const other = new LumeApiError({
      status: 409,
      code: "conflict.stale",
      params: {},
      fields: [],
      traceId: null,
    });

    // when
    const refusal = await act(() => result.current.afterRefusal(other));

    // then
    expect(refusal).toBe(other);
  });
});
