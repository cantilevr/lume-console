import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it } from "vitest";
import { isApiFailure, isUnreachable } from "@/platform/api/failures";

describe("isUnreachable", () => {
  it("holds when there was no answer", () => {
    // given
    const error = new LumeApiError({ status: null, code: "client.api.unreachable", traceId: null });

    // when
    const result = isUnreachable(error);

    // then
    expect(result).toBe(true);
  });

  it("holds on a 5xx", () => {
    // given
    const error = new LumeApiError({ status: 503, code: "server.unavailable", traceId: null });

    // when
    const result = isUnreachable(error);

    // then
    expect(result).toBe(true);
  });

  it("doesn't hold on a refusal", () => {
    // given
    const error = new LumeApiError({ status: 409, code: "conflict.stale", traceId: null });

    // when
    const result = isUnreachable(error);

    // then
    expect(result).toBe(false);
  });

  it("doesn't hold on an error that isn't the API's", () => {
    // when
    const result = isUnreachable(new Error("a bug"));

    // then
    expect(result).toBe(false);
  });
});

describe("isApiFailure", () => {
  it("holds for the API's failures", () => {
    // when
    const result = isApiFailure(
      new LumeApiError({ status: 429, code: "identity.link.too_soon", traceId: null }),
    );

    // then
    expect(result).toBe(true);
  });

  it("doesn't hold for any other error", () => {
    // when
    const result = isApiFailure(new Error("a bug"));

    // then
    expect(result).toBe(false);
  });
});
