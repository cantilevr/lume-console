import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it } from "vitest";
import { failureOf } from "@/platform/errors/failure-of";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

const sentences = {
  unreachable: "Couldn't send the link. Try again.",
  bug: "Something went wrong.",
};

describe("failureOf", () => {
  it("gives no answer the unreachable sentence, with no reference", () => {
    // given
    const error = new LumeApiError({ status: null, code: "client.api.unreachable", traceId: null });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({ text: "Couldn't send the link. Try again.", reference: null });
  });

  it("gives a 5xx the unreachable sentence, with its reference", () => {
    // given
    const error = new LumeApiError({ status: 500, code: "server.error", traceId: TRACE_ID });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({ text: "Couldn't send the link. Try again.", reference: TRACE_ID });
  });

  it("gives a refusal on fields the bug sentence, with its reference", () => {
    // given
    const fields = [{ field: "name", code: "account.name.too_long", params: {} }];
    const error = new LumeApiError({
      status: 422,
      code: "request.invalid",
      fields,
      traceId: TRACE_ID,
    });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({ text: "Something went wrong.", reference: TRACE_ID });
  });

  it("gives any other refusal its code's sentence, with no reference", () => {
    // given
    const error = new LumeApiError({
      status: 429,
      code: "identity.link.too_soon",
      traceId: TRACE_ID,
    });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({
      text: "Wait a minute before asking for another link.",
      reference: null,
    });
  });

  it("gives a refusal on the fields named their own sentence, with no reference", () => {
    // given
    const fields = [{ field: "email", code: "identity.email.unknown", params: {} }];
    const error = new LumeApiError({
      status: 422,
      code: "request.invalid",
      fields,
      traceId: TRACE_ID,
    });

    // when
    const failure = failureOf(error, { ...sentences, fields: ["email"] });

    // then
    expect(failure).toEqual({
      text: "No account uses this email. Check it, or ask whoever invited you.",
      reference: null,
    });
  });

  it("gives a refusal only a bug in Console can cause the bug sentence, even on a field named", () => {
    // given
    const fields = [{ field: "email", code: "request.field.malformed", params: {} }];
    const error = new LumeApiError({
      status: 400,
      code: "request.malformed",
      fields,
      traceId: TRACE_ID,
    });

    // when
    const failure = failureOf(error, { ...sentences, fields: ["email"] });

    // then
    expect(failure).toEqual({ text: "Something went wrong.", reference: TRACE_ID });
  });
});
