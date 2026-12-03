import { LumeApiError } from "@cantilevr/lume-api-client";
import { describe, expect, it } from "vitest";
import { causedByConsole } from "@/platform/errors/caused-by-console";

function anError(code: string, fieldCodes: string[] = []) {
  const fields = fieldCodes.map((fieldCode) => ({ field: "email", code: fieldCode, params: {} }));
  return new LumeApiError({ status: 422, code, fields, traceId: null });
}

describe("causedByConsole", () => {
  it.each([
    ["an answer Console couldn't read", anError("client.api.unexpected")],
    ["a code only a bug in Console can cause", anError("request.malformed")],
    [
      "a field refusal only a bug in Console can cause",
      anError("request.invalid", ["request.field.unknown"]),
    ],
  ])("holds for %s", (_, error) => {
    // when
    const result = causedByConsole(error);

    // then
    expect(result).toBe(true);
  });

  it.each([
    ["a refusal", anError("conflict.stale")],
    ["a field refusal", anError("request.invalid", ["email.invalid"])],
  ])("doesn't hold for %s", (_, error) => {
    // when
    const result = causedByConsole(error);

    // then
    expect(result).toBe(false);
  });
});
