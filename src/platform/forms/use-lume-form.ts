import { codeOf, LumeApiError } from "@cantilevr/lume-api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import {
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
  useForm,
  type UseFormReturn,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { isUnreachable } from "@/platform/api/failures";
import { causedByConsole } from "@/platform/errors/caused-by-console";
import type { Failure } from "@/platform/errors/form-alert";
import { referenceOf } from "@/platform/errors/reference-of";
import { textFor } from "@/platform/i18n/text-for";

type RequestSchema = Parameters<typeof codeOf>[1] & z.ZodObject;

type Issue = Parameters<typeof codeOf>[0];

export type Action<Values> = {
  run: (values: Values) => Promise<unknown>;
  pending: boolean;
};

type Options<Schema extends RequestSchema> = {
  schema: Schema;
  defaults: DefaultValues<z.output<Schema>>;
  action: Action<z.output<Schema>>;
  unreachableText?: string;
};

export type LumeFormState<Values extends FieldValues> = {
  methods: UseFormReturn<Values, unknown, Values>;
  submit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  failure: Failure | null;
  isSaving: boolean;
};

export function useLumeForm<Schema extends RequestSchema>({
  schema,
  defaults,
  action,
  unreachableText,
}: Options<Schema>): LumeFormState<z.output<Schema>> {
  const { t } = useTranslation("platform");
  const [failure, setFailure] = useState<Failure | null>(null);
  const methods = useForm<z.output<Schema>, unknown, z.output<Schema>>({
    mode: "onTouched",
    defaultValues: defaults,
    resolver: trimmingText(apiRules(schema)),
  });

  useEffect(() => {
    const { unsubscribe } = methods.watch(() => setFailure(null));
    return unsubscribe;
  }, [methods]);

  async function save(values: z.output<Schema>) {
    try {
      await action.run(values);
    } catch (error) {
      if (!(error instanceof LumeApiError)) throw error;
      if (isOnItsFields(error, Object.keys(defaults))) showUnderFields(methods, error);
      else
        setFailure(
          failureOf(error, {
            unreachable: unreachableText ?? t("couldntSave"),
            bug: t("consoleBug"),
          }),
        );
    }
  }

  async function submit(event?: React.BaseSyntheticEvent) {
    setFailure(null);
    await methods.handleSubmit(save)(event);
  }

  return { methods, submit, failure, isSaving: action.pending };
}

function apiRules<Schema extends RequestSchema>(schema: Schema) {
  return zodResolver(schema, {
    error: (issue) => textFor({ code: codeOf(issue as Issue, schema), params: paramsOf(issue) }),
  }) as unknown as Resolver<z.output<Schema>, unknown, z.output<Schema>>;
}

function paramsOf(issue: { code?: string; maximum?: unknown; minimum?: unknown }) {
  if (issue.code === "too_big") return { max: Number(issue.maximum) };
  if (issue.code === "too_small") return { min: Number(issue.minimum) };
  return {};
}

function trimmingText<Values extends FieldValues>(
  resolver: Resolver<Values, unknown, Values>,
): Resolver<Values, unknown, Values> {
  return (values, context, options) => resolver(trimmed(values), context, options);
}

function trimmed<Values extends FieldValues>(values: Values) {
  const entries = Object.entries(values).map(([name, value]) => [
    name,
    typeof value === "string" ? value.trim() : value,
  ]);
  return Object.fromEntries(entries) as Values;
}

function showUnderFields<Values extends FieldValues>(
  methods: UseFormReturn<Values, unknown, Values>,
  error: LumeApiError,
) {
  error.fields.forEach((refusal, index) =>
    methods.setError(
      refusal.field as Path<Values>,
      { type: refusal.code, message: textFor(refusal) },
      { shouldFocus: index === 0 },
    ),
  );
}

function isOnItsFields(error: LumeApiError, names: string[]) {
  return (
    error.fields.length > 0 &&
    !causedByConsole(error) &&
    error.fields.every((refusal) => names.includes(refusal.field))
  );
}

type Sentences = {
  unreachable: string;
  bug: string;
};

function failureOf(error: LumeApiError, sentences: Sentences): Failure {
  if (isUnreachable(error)) return { text: sentences.unreachable, reference: referenceOf(error) };
  if (error.fields.length > 0) return { text: sentences.bug, reference: error.traceId };
  return { text: textFor(error), reference: referenceOf(error) };
}
