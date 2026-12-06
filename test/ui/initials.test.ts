import { describe, expect, it } from "vitest";
import { initialsOf } from "@/ui/initials";

describe("initialsOf", () => {
  it.each([
    ["Casa Ferreira", "CF"],
    ["Casa de Pasto Ferreira", "CF"],
    ["adega", "A"],
    ["  ", ""],
  ])("gives %j the initials %j", (name, initials) => {
    // then
    expect(initialsOf(name)).toBe(initials);
  });
});
