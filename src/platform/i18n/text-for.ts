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
];

// A code comes from the API at run time, so it can't be one of the typed keys.
const lookUp = i18next.t.bind(i18next) as unknown as LookUp;

export function textFor({ code, params }: Refusal) {
  if (consoleBugs.includes(code)) return i18next.t("consoleBug", { ns: "platform" });
  return lookUp([code, "noSentence"], { ...params, ns: [moduleOf(code), "platform"] });
}

function moduleOf(code: string) {
  return code.split(".")[0];
}
