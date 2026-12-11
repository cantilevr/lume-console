import i18next from "i18next";

type Refusal = {
  code: string;
  params?: Record<string, unknown>;
};

type LookUp = (keys: string[], options: { ns: string[] } & Record<string, unknown>) => string;

const consoleBugs = [
  "request.malformed",
  "request.field.malformed",
  "request.field.unknown",
  "request.idempotency_key.missing",
  "request.idempotency_key.invalid",
  "request.route_unknown",
  "request.method_not_allowed",
  "request.unsupported_type",
  "command.id_reused",
  "command.occurred_at.invalid",
  "paging.cursor.invalid",
  "paging.limit.invalid",
  "listing.offer.repeated",
];

type Exists = (key: string, options: { ns: string[] }) => boolean;

// A code comes from the API at run time, so it can't be one of the typed keys.
const lookUp = i18next.t.bind(i18next) as unknown as LookUp;
const exists = i18next.exists.bind(i18next) as unknown as Exists;

export function textFor({ code, params }: Refusal) {
  if (isConsoleBug(code)) return i18next.t("consoleBug", { ns: "platform" });
  return lookUp([code, "noSentence"], { ...params, ns: namespacesOf(code) });
}

export function isConsoleBug(code: string) {
  return consoleBugs.includes(code);
}

export function hasSentence(code: string) {
  return exists(code, { ns: namespacesOf(code) });
}

function namespacesOf(code: string) {
  return [moduleOf(code), "platform"];
}

function moduleOf(code: string) {
  return code.split(".")[0];
}
