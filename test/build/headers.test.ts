import { describe, expect, it } from "vitest";
import { headersFor } from "../../build/headers";

const production = {
  apiUrl: "https://api.lumeserve.com",
  uploadOrigin: "https://abc123.r2.cloudflarestorage.com",
  filesOrigin: "https://files.lumeserve.com",
  sentryDsn: "https://key@o1.ingest.de.sentry.io/2",
};

function header(file: string, name: string) {
  const line = file.split("\n").find((each) => each.trimStart().startsWith(`${name}: `));
  return line?.trimStart().slice(name.length + 2);
}

describe("headersFor", () => {
  it("sends every header to every address", () => {
    // when
    const file = headersFor(production);

    // then
    expect(file.split("\n")[0]).toBe("/*");
    expect(header(file, "Referrer-Policy")).toBe("no-referrer");
    expect(header(file, "X-Content-Type-Options")).toBe("nosniff");
    expect(header(file, "Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), payment=()",
    );
  });

  it("lets Console reach only its own addresses", () => {
    // when
    const file = headersFor(production);

    // then
    expect(header(file, "Content-Security-Policy")?.split("; ")).toEqual([
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' https://files.lumeserve.com blob:",
      "connect-src 'self' https://api.lumeserve.com https://abc123.r2.cloudflarestorage.com https://o1.ingest.de.sentry.io",
      "font-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'none'",
      "form-action 'self'",
    ]);
  });

  it("leaves out an address that isn't set or is on Console's own origin", () => {
    // when
    const file = headersFor({ apiUrl: "/api" });

    // then
    const policy = header(file, "Content-Security-Policy")?.split("; ");
    expect(policy).toContain("img-src 'self' blob:");
    expect(policy).toContain("connect-src 'self'");
  });
});
