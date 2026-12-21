import { getGetMeQueryKey, LumeApiError } from "@cantilevr/lume-api-client";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../builders/identity";
import { makeQueryClient } from "@/platform/api/query-client";
import { endSessionOn401 } from "@/platform/api/session";

function refusal(status: number, code: string) {
  return new LumeApiError({ status, code, traceId: null });
}

function signedIn() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(getGetMeQueryKey(), aMe());
  queryClient.setQueryData(["/accounts"], { items: [] });
  return queryClient;
}

describe("endSessionOn401", () => {
  it("clears the cache and ends the session on a 401 once you have answered", () => {
    // given
    const queryClient = signedIn();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(refusal(401, "auth.required"), queryClient, onSessionEnded);

    // then
    expect(onSessionEnded).toHaveBeenCalledOnce();
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  it("sends you to sign in at the address a call names, else to /sign-in?ended", () => {
    // given
    const queryClient = signedIn();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(refusal(401, "auth.required"), signedIn(), onSessionEnded);
    endSessionOn401(refusal(401, "auth.required"), queryClient, onSessionEnded, {
      signInHref: "/sign-in?authorization=an-id",
    });

    // then
    expect(onSessionEnded.mock.calls).toEqual([
      ["/sign-in?ended"],
      ["/sign-in?authorization=an-id"],
    ]);
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });

  it("leaves a 401 on a call that ends the session itself to that call", () => {
    // given
    const queryClient = signedIn();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(refusal(401, "auth.required"), queryClient, onSessionEnded, {
      endsSession: true,
    });

    // then
    expect(onSessionEnded).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(getGetMeQueryKey())).toBeDefined();
  });

  it("leaves a 401 before you have answered to the signed-in layout", () => {
    // given
    const queryClient = new QueryClient();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(refusal(401, "auth.required"), queryClient, onSessionEnded);

    // then
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it("still ends the session long after you were loaded", () => {
    // given
    vi.useFakeTimers();
    const queryClient = makeQueryClient({ onSessionEnded: vi.fn(), onAccessChanged: vi.fn() });
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    vi.useRealTimers();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(refusal(401, "auth.required"), queryClient, onSessionEnded);

    // then
    expect(onSessionEnded).toHaveBeenCalledOnce();
  });

  it.each([
    ["a 401 that isn't the session's", refusal(401, "identity.link.invalid")],
    ["a 403", refusal(403, "access.denied")],
    ["no answer", refusal(0, "client.api.unreachable")],
    ["an error that isn't the API's", new Error("boom")],
  ])("ignores %s", (_, error) => {
    // given
    const queryClient = signedIn();
    const onSessionEnded = vi.fn();

    // when
    endSessionOn401(error, queryClient, onSessionEnded);

    // then
    expect(onSessionEnded).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(getGetMeQueryKey())).toBeDefined();
  });
});
