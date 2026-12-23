type Addresses = {
  apiUrl?: string;
  uploadOrigin?: string;
  filesOrigin?: string;
  sentryDsn?: string;
};

export function headersFor({ apiUrl, uploadOrigin, filesOrigin, sentryDsn }: Addresses): string {
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    sources("img-src", ["'self'", originOf(filesOrigin), "blob:"]),
    sources("connect-src", [
      "'self'",
      originOf(apiUrl),
      originOf(uploadOrigin),
      originOf(sentryDsn),
    ]),
    "font-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ];

  return [
    "/*",
    `  Content-Security-Policy: ${policy.join("; ")}`,
    "  Referrer-Policy: no-referrer",
    "  X-Content-Type-Options: nosniff",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()",
    "",
  ].join("\n");
}

function sources(directive: string, values: (string | undefined)[]): string {
  return [directive, ...values.filter((value) => value !== undefined)].join(" ");
}

function originOf(address: string | undefined): string | undefined {
  if (!URL.canParse(address ?? "")) return undefined;
  return new URL(address as string).origin;
}
