import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

afterEach(() => localStorage.clear());
