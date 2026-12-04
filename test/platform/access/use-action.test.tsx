import { permissionOf, useChangeMe } from "@cantilevr/lume-api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../builders/identity";
import { useAction } from "@/platform/access/use-action";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, apiUrl, refuse } from "@/platform/testing/api";

function renderAction(onDone?: () => void) {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => useAction({ permission: permissionOf.changeMe, mutation: useChangeMe(), onDone }),
    { wrapper },
  );
}

describe("useAction", () => {
  it("sends the call and answers what the API answered, then runs onDone", async () => {
    // given
    const me = aMe({ language: "pt" });
    api.use(http.patch(`${apiUrl}/identity/me`, () => HttpResponse.json(me)));
    const onDone = vi.fn();
    const { result } = renderAction(onDone);

    // when
    const answer = await act(() => result.current.run({ data: { language: "pt" } }));

    // then
    expect(answer).toEqual(me);
    expect(onDone).toHaveBeenCalledWith(me, { data: { language: "pt" } });
  });

  it("names its permission", () => {
    // when
    const { result } = renderAction();

    // then
    expect(result.current.permission).toBe("identity:me:change-language");
  });

  it("is pending while the call runs", async () => {
    // given
    api.use(
      http.patch(`${apiUrl}/identity/me`, async () => {
        await delay(100);
        return HttpResponse.json(aMe());
      }),
    );
    const { result } = renderAction();

    // when
    act(() => void result.current.run({ data: { language: "pt" } }));

    // then
    await waitFor(() => expect(result.current.pending).toBe(true));
    await waitFor(() => expect(result.current.pending).toBe(false));
  });

  it("throws a refusal and keeps it as its error, without running onDone", async () => {
    // given
    api.use(refuse("patch", "/identity/me", 400, "language.invalid"));
    const onDone = vi.fn();
    const { result } = renderAction(onDone);

    // when
    const run = act(() => result.current.run({ data: { language: "pt" } }));

    // then
    await expect(run).rejects.toMatchObject({ code: "language.invalid" });
    await waitFor(() => expect(result.current.error).toMatchObject({ code: "language.invalid" }));
    expect(onDone).not.toHaveBeenCalled();
  });
});
