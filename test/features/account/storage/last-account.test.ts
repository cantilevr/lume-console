import { describe, expect, it } from "vitest";
import {
  forgetLastAccount,
  lastAccount,
  rememberLastAccount,
} from "@/features/account/storage/last-account";

describe("the last account", () => {
  it("is kept in this browser, as lume.lastAccount", () => {
    // when
    rememberLastAccount("6f1c2a54-0e7b-4d8c-9a3e-1b2c3d4e5f60");

    // then
    expect(localStorage.getItem("lume.lastAccount")).toBe("6f1c2a54-0e7b-4d8c-9a3e-1b2c3d4e5f60");
    expect(lastAccount()).toBe("6f1c2a54-0e7b-4d8c-9a3e-1b2c3d4e5f60");
  });

  it("is forgotten, as on signing out", () => {
    // given
    rememberLastAccount("6f1c2a54-0e7b-4d8c-9a3e-1b2c3d4e5f60");

    // when
    forgetLastAccount();

    // then
    expect(lastAccount()).toBeNull();
  });
});
