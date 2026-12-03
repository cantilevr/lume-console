import { afterAll, afterEach, beforeAll } from "vitest";
import { api, startApi } from "@/platform/testing/api";

beforeAll(startApi);
afterEach(() => api.resetHandlers());
afterAll(() => api.close());
