import { describe, expect, it } from "vitest";
import { fileRefusal } from "@/features/cellar/components/file-refusal";

describe("fileRefusal", () => {
  it("names the file's size in MB, rounded up to one decimal", () => {
    // given
    const file = new File([new Uint8Array(Math.round(12.71 * 1_048_576))], "sheet.pdf");

    // when
    const refusal = fileRefusal("cellar.sheet.too_large", file);

    // then
    expect(refusal).toEqual({
      text: "Up to 10 MB. This file is 12.8 MB.",
      reference: null,
      isFileRefused: true,
    });
  });
});
