import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SUGGEST_AFTER_MS, useSuggestions } from "@/features/cellar/api/use-suggestions";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL, refuse } from "@/platform/testing/api";

const accountId = crypto.randomUUID();

function recordAsked(values: string[]) {
  const asked: string[] = [];
  api.use(
    http.get(`${API_URL}/accounts/${accountId}/cellar/suggestions`, ({ request }) => {
      asked.push(new URL(request.url).searchParams.toString());
      return HttpResponse.json({ values });
    }),
  );

  return asked;
}

function renderSuggestions(typed: string) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(({ text }) => useSuggestions(accountId, "producer", text), {
    wrapper,
    initialProps: { text: typed },
  });
}

async function wait(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useSuggestions", () => {
  it("asks for the values starting with what's typed, once typing stops", async () => {
    // given
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const asked = recordAsked(["Quinta do Crasto", "Quinta do Vallado"]);
    const { result, rerender } = renderSuggestions("Qu");

    // when
    await wait(SUGGEST_AFTER_MS - 1);
    rerender({ text: "Qui" });
    await wait(SUGGEST_AFTER_MS - 1);
    rerender({ text: "Quin " });
    await wait(SUGGEST_AFTER_MS);

    // then
    await vi.waitFor(() =>
      expect(result.current).toEqual(["Quinta do Crasto", "Quinta do Vallado"]),
    );
    expect(asked).toEqual(["field=producer&prefix=Quin"]);
  });

  it("asks for nothing under two characters", async () => {
    // given
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const asked = recordAsked(["Quinta do Crasto"]);

    // when
    const { result } = renderSuggestions(" Q ");
    await wait(SUGGEST_AFTER_MS);

    // then
    expect(result.current).toEqual([]);
    expect(asked).toEqual([]);
  });

  it("offers none at once when what's typed drops under two characters", async () => {
    // given
    const asked = recordAsked(["Quinta do Crasto"]);
    const { result, rerender } = renderSuggestions("Qu");
    await waitFor(() => expect(result.current).toEqual(["Quinta do Crasto"]));

    // when
    rerender({ text: "Q" });

    // then
    expect(result.current).toEqual([]);
    expect(asked).toEqual(["field=producer&prefix=Qu"]);
  });

  it("offers only the suggestions still starting with what's typed, case and accents ignored, until the next answer", async () => {
    // given
    const asked = recordAsked(["Quinta do Crasto", "Quinta do Vallado", "Quinta da Pellada"]);
    const { result, rerender } = renderSuggestions("Quinta");
    await waitFor(() => expect(result.current).toHaveLength(3));

    // when
    rerender({ text: "quínta do v" });

    // then
    expect(result.current).toEqual(["Quinta do Vallado"]);
    expect(asked).toEqual(["field=producer&prefix=Quinta"]);
  });

  it("offers none once what's typed no longer starts any suggestion", async () => {
    // given
    recordAsked(["Quinta do Crasto"]);
    const { result, rerender } = renderSuggestions("Quinta");
    await waitFor(() => expect(result.current).toEqual(["Quinta do Crasto"]));

    // when
    rerender({ text: "Niepoort" });

    // then
    expect(result.current).toEqual([]);
  });

  it("offers none when asking for them fails", async () => {
    // given
    api.use(refuse("get", `/accounts/${accountId}/cellar/suggestions`, 500, "server.error"));

    // when
    const { result } = renderSuggestions("Quinta");

    // then
    await waitFor(() => expect(result.current).toEqual([]));
  });
});
