import { LumeApiError } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../../builders/account";
import { useWineLanguages } from "@/features/cellar/api/wine-languages";
import { accountQuery } from "@/platform/access/account-query";
import { makeQueryClient } from "@/platform/api/query-client";
import type { Language } from "@/platform/i18n/language";
import { answer, api } from "@/platform/testing/api";

async function renderLanguages(languages: Language[]) {
  const account = anAccount({ languages });
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  queryClient.setQueryData(accountQuery(account.id).queryKey, account);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useWineLanguages(account.id), { wrapper });
  await waitFor(() => expect(result.current).not.toBeNull());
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
  it("sends a wine's texts in the account's languages only, a text left with none as null", async () => {
    // given
    const { result } = await renderLanguages(["pt"]);

    // when
    const sent = result.current.sendable({
      name: { en: "Reserve" },
      notes: { pt: "Frutado", en: "Fruity" },
      offers: [{ label: { pt: "Magnum", en: "Magnum" } }, { label: null }],
    });

    // then
    expect(sent).toEqual({
      name: null,
      notes: { pt: "Frutado" },
      offers: [{ label: { pt: "Magnum" } }, { label: null }],
    });
  });

  it("loads the account again, and names the language, when a language it no longer has is refused", async () => {
    // given
    const { result, queryClient, account } = await renderLanguages(["pt", "en"]);
    api.use(answer("get", `/accounts/${account.id}`, { ...account, languages: ["pt"] }));

    // when
    const refusal = await act(() => result.current.afterRefusal(languageUnused("en")));

    // then
    expect(queryClient.getQueryData(accountQuery(account.id).queryKey)?.languages).toEqual(["pt"]);
    expect((refusal as LumeApiError).fields).toEqual([
      { field: "name.en", code: "listing.language.unused", params: { language: "English" } },
    ]);
  });

  it("leaves any other refusal as it is", async () => {
    // given
    const { result } = await renderLanguages(["pt"]);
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
