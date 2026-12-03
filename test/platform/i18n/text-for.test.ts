import { describe, expect, it } from "vitest";
import { changeLanguage } from "@/platform/i18n/language";
import { hasSentence, isConsoleBug, textFor } from "@/platform/i18n/text-for";

describe("textFor", () => {
  it("reads a module's code from that module's namespace", () => {
    // when
    const text = textFor({ code: "identity.link.too_soon" });

    // then
    expect(text).toBe("Wait a minute before asking for another link.");
  });

  it("reads a shared code from platform's namespace", () => {
    // when
    const text = textFor({ code: "conflict.stale" });

    // then
    expect(text).toBe("This was changed by someone else since you opened it.");
  });

  it("fills in the code's params", () => {
    // when
    const text = textFor({ code: "email.too_long", params: { max: 254 } });

    // then
    expect(text).toBe("Up to 254 characters.");
  });

  it("gives a code only a bug in Console can cause the one sentence they share", () => {
    // when
    const text = textFor({ code: "request.idempotency_key.missing" });

    // then
    expect(text).toBe(
      "Something went wrong. Try again, and if it keeps happening, send us the reference.",
    );
  });

  it("says this couldn't be done for a code with no sentence", () => {
    // when
    const text = textFor({ code: "cellar.wine.unknown" });

    // then
    expect(text).toBe("This couldn't be done.");
  });

  it("speaks the language in effect once it switches", async () => {
    // given
    await changeLanguage("pt");

    // when
    const text = textFor({ code: "identity.link.too_soon" });

    // then
    expect(text).toBe("Aguarde um minuto antes de pedir outro link.");
  });
});

describe("hasSentence", () => {
  it("holds for a module's code", () => {
    // when
    const result = hasSentence("identity.link.too_soon");

    // then
    expect(result).toBe(true);
  });

  it("holds for a shared code", () => {
    // when
    const result = hasSentence("conflict.stale");

    // then
    expect(result).toBe(true);
  });

  it("doesn't hold for a code with no sentence", () => {
    // when
    const result = hasSentence("cellar.wine.unknown");

    // then
    expect(result).toBe(false);
  });
});

describe("isConsoleBug", () => {
  it("holds for a code only a bug in Console can cause", () => {
    // when
    const result = isConsoleBug("request.idempotency_key.missing");

    // then
    expect(result).toBe(true);
  });

  it("doesn't hold for a refusal", () => {
    // when
    const result = isConsoleBug("conflict.stale");

    // then
    expect(result).toBe(false);
  });
});
