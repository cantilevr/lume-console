import { LumeApiError } from "@cantilevr/lume-api-client";
import * as Sentry from "@sentry/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { reportBug, reportToSentry } from "@/platform/errors/sentry";

const TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";

let sent: Sentry.ErrorEvent[] = [];

beforeAll(() => {
  Sentry.init({
    dsn: "https://public@o0.ingest.de.sentry.io/0",
    defaultIntegrations: false,
    beforeSend: (event) => {
      sent.push(event);
      return null;
    },
  });
});

beforeEach(() => {
  sent = [];
});

async function report(error: LumeApiError) {
  reportToSentry(error);
  await Sentry.flush();
}

describe("reportToSentry", () => {
  it("sends an answer Console couldn't read, with its trace id", async () => {
    // when
    await report(
      new LumeApiError({ status: 200, code: "client.api.unexpected", traceId: TRACE_ID }),
    );

    // then
    expect(sent).toHaveLength(1);
    expect(sent[0].tags).toEqual({ trace_id: TRACE_ID });
  });

  it("sends a code only a bug in Console can cause", async () => {
    // when
    await report(new LumeApiError({ status: 400, code: "request.malformed", traceId: TRACE_ID }));

    // then
    expect(sent).toHaveLength(1);
  });

  it("sends a field refusal only a bug in Console can cause", async () => {
    // given
    const fields = [{ field: "emial", code: "request.field.unknown", params: {} }];

    // when
    await report(
      new LumeApiError({ status: 422, code: "request.invalid", fields, traceId: TRACE_ID }),
    );

    // then
    expect(sent).toHaveLength(1);
  });

  it.each([
    ["a 5xx, which the API reports", 500, "server.error"],
    ["a refusal", 409, "conflict.stale"],
    ["no answer", null, "client.api.unreachable"],
  ])("never sends %s", async (_, status, code) => {
    // when
    await report(new LumeApiError({ status, code, traceId: TRACE_ID }));

    // then
    expect(sent).toEqual([]);
  });
});

describe("reportBug", () => {
  it("sends a bug in Console", async () => {
    // when
    reportBug(new TypeError("a bug"));
    await Sentry.flush();

    // then
    expect(sent.map((event) => event.exception?.values?.[0]?.value)).toEqual(["a bug"]);
  });
});
