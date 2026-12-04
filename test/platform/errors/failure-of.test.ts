import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it } from "vitest";
import { failureOf } from "@/platform/errors/failure-of";

const traceId = "4bf92f3577b34da6a3ce929d0e0e4736";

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
    const error = new LumeApiError({ status: 500, code: "server.error", traceId });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({ text: "Couldn't send the link. Try again.", reference: traceId });
  });

  it("gives a refusal on fields the bug sentence, with its reference", () => {
    // given
    const fields = [{ field: "name", code: "account.name.too_long", params: {} }];
    const error = new LumeApiError({ status: 422, code: "request.invalid", fields, traceId });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({ text: "Something went wrong.", reference: traceId });
  });

  it("gives any other refusal its code's sentence, with no reference", () => {
    // given
    const error = new LumeApiError({ status: 429, code: "identity.link.too_soon", traceId });

    // when
    const failure = failureOf(error, sentences);

    // then
    expect(failure).toEqual({
      text: "Wait a minute before asking for another link.",
      reference: null,
    });
  });
});
