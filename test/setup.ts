import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

configure({ asyncUtilTimeout: 3000 });

afterEach(cleanup);

afterEach(() => localStorage.clear());
