import { configure } from "@cantilevr/lume-api-client";
import { http, HttpResponse, type JsonBodyType } from "msw";
import { setupServer } from "msw/node";

export const apiUrl = "http://api.lume.test";

export const api = setupServer();

type Method = "get" | "post" | "patch" | "put" | "delete";

export function answer(method: Method, path: string, body: JsonBodyType) {
  return http[method](`${apiUrl}${path}`, () => HttpResponse.json(body));
}

export function refuse(method: Method, path: string, status: number, code: string) {
  return http[method](`${apiUrl}${path}`, () =>
    HttpResponse.json(
      { type: "about:blank", status, code },
      { status, headers: { "Content-Type": "application/problem+json" } },
    ),
  );
}

export function startApi() {
  configure({ baseUrl: apiUrl, retries: 0 });
  api.listen({ onUnhandledFrame: "error" });
}
