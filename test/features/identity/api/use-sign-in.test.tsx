import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  heldSignInToken,
  holdSignInToken,
  releaseSignInToken,
  useSignIn,
} from "@/features/identity/api/use-sign-in";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, API_URL, refuse } from "@/platform/testing/api";

function renderUseSignIn() {
  const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
  queryClient.setQueryData(["someone else's"], "data");

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSignIn(), { wrapper });
  return { result, queryClient };
}

afterEach(() => {
  releaseSignInToken();
});

describe("useSignIn", () => {
  it("sends the token to POST /identity/sessions and clears the cache", async () => {
    // given
    const sent: unknown[] = [];
    api.use(
      http.post(`${API_URL}/identity/sessions`, async ({ request }) => {
        sent.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { result, queryClient } = renderUseSignIn();

    // when
    await act(() => result.current.run("a-token"));

    // then
    expect(sent).toEqual([{ token: "a-token" }]);
    expect(queryClient.getQueryData(["someone else's"])).toBeUndefined();
  });

  it("keeps the cache when the link is refused", async () => {
    // given
    api.use(refuse("post", "/identity/sessions", 401, "identity.link.invalid"));
    const { result, queryClient } = renderUseSignIn();

    // when
    const running = act(() => result.current.run("a-token"));

    // then
    await expect(running).rejects.toMatchObject({ code: "identity.link.invalid" });
    expect(queryClient.getQueryData(["someone else's"])).toBe("data");
  });
});

describe("holding the sign-in token", () => {
  it("holds the token from the address's fragment until it's released", () => {
    // when
    const isHeld = holdSignInToken("token=a-token");

    // then
    expect(isHeld).toBe(true);
    expect(heldSignInToken()).toBe("a-token");
    releaseSignInToken();
    expect(heldSignInToken()).toBeNull();
  });

  it("keeps the held token when the fragment has none", () => {
    // given
    holdSignInToken("#token=a-token");

    // when
    const isHeld = holdSignInToken("");

    // then
    expect(isHeld).toBe(false);
    expect(heldSignInToken()).toBe("a-token");
  });

  it("holds nothing from an empty token or another fragment", () => {
    // when
    const held = [holdSignInToken("token="), holdSignInToken("section-2")];

    // then
    expect(held).toEqual([false, false]);
    expect(heldSignInToken()).toBeNull();
  });
});
