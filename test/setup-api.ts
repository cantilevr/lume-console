import { afterAll, afterEach, beforeAll } from "vitest";
import { api, failOnUnanswered, startApi } from "@/platform/testing/api";

beforeAll(startApi);

afterEach(() => {
  api.resetHandlers();
  failOnUnanswered();
});

afterAll(() => api.close());
