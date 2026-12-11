import { configure } from "@cantilevr/lume-api-client";
import { http, HttpResponse, type JsonBodyType } from "msw";
import { setupServer } from "msw/node";
import { onTestFinished } from "vitest";

export const apiUrl = "http://api.lume.test";

export const api = setupServer();

type Method = "get" | "post" | "patch" | "put" | "delete";

export function answer(method: Method, path: string, body: JsonBodyType) {
  return http[method](`${apiUrl}${path}`, () => HttpResponse.json(body));
}

type Details = {
  params?: Record<string, unknown>;
  errors?: { field: string; code: string; params: Record<string, unknown> }[];
  traceId?: string;
};

export function refuse(
  method: Method,
  path: string,
  status: number,
  code: string,
  { params, errors, traceId }: Details = {},
) {
  return http[method](`${apiUrl}${path}`, () =>
    HttpResponse.json(
      { type: "about:blank", status, code, params, errors },
      { status, headers: problemHeaders(traceId) },
    ),
  );
}

export function answerOnRelease(method: Method, path: string, body: JsonBodyType | undefined) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  onTestFinished(release);
  const handler = http[method](`${apiUrl}${path}`, async () => {
    await released;
    return body === undefined ? new HttpResponse(null, { status: 204 }) : HttpResponse.json(body);
  });
  return { handler, release };
}

export function noAnswer(method: Method, path: string) {
  return http[method](`${apiUrl}${path}`, () => HttpResponse.error());
}

function problemHeaders(traceId: string | undefined): Record<string, string> {
  const headers = { "Content-Type": "application/problem+json" };
  return traceId ? { ...headers, "Lume-Trace-Id": traceId } : headers;
}

const unanswered: string[] = [];

export function startApi() {
  configure({ baseUrl: apiUrl, retries: 0 });
  api.listen({ onUnhandledFrame: "error" });
  api.events.on("request:unhandled", ({ request }) => {
    unanswered.push(`${request.method} ${new URL(request.url).pathname}`);
  });
}

export function failOnUnanswered() {
  const calls = unanswered.splice(0);
  if (calls.length > 0) {
    throw new Error(`No answer for ${calls.join(", ")}: answer every call the test makes`);
  }
}
