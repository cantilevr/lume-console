import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it } from "vitest";
import { referenceOf } from "@/platform/errors/reference-of";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

function anError(status: number | null, code: string, trace: string | null = TRACE_ID) {
  return new LumeApiError({ status, code, traceId: trace });
}

describe("referenceOf", () => {
  it("gives a 5xx's trace id", () => {
    // when
    const result = referenceOf(anError(500, "server.error"));

    // then
    expect(result).toBe(TRACE_ID);
  });

  it("gives a code with no sentence its trace id", () => {
    // when
    const result = referenceOf(anError(400, "cellar.wine.new"));

    // then
    expect(result).toBe(TRACE_ID);
  });

  it("gives a code only a bug in Console can cause its trace id", () => {
    // when
    const result = referenceOf(anError(400, "request.malformed"));

    // then
    expect(result).toBe(TRACE_ID);
  });

  it("gives an answer Console couldn't read its trace id", () => {
    // when
    const result = referenceOf(anError(200, "client.api.unexpected"));

    // then
    expect(result).toBe(TRACE_ID);
  });

  it("gives a refusal with a sentence no reference", () => {
    // when
    const result = referenceOf(anError(409, "conflict.stale"));

    // then
    expect(result).toBeNull();
  });

  it("gives no reference when there was no answer", () => {
    // when
    const result = referenceOf(anError(null, "client.api.unreachable", null));

    // then
    expect(result).toBeNull();
  });
});
