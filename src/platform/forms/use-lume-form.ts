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
  useWatch,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { savedMs, useSavedFor } from "./use-saved-for";
import { isAccessChanged } from "@/platform/api/access-changed";
import { failureOf, isOnFields } from "@/platform/errors/failure-of";
import type { Failure } from "@/platform/errors/form-alert";
import { textFor } from "@/platform/i18n/text-for";

type RequestSchema = Parameters<typeof codeOf>[1] & z.ZodObject;

type Issue = Parameters<typeof codeOf>[0];

export type Action<Values, Answer = unknown> = {
  run: (values: Values) => Promise<Answer>;
  pending: boolean;
};

export type Edits<Values, Answer> = {
  valuesOf: (answer: Answer) => DefaultValues<Values>;
  loadLatest: () => Promise<DefaultValues<Values>>;
};

type Options<Schema extends RequestSchema, Answer> = {
  schema: Schema;
  defaults: DefaultValues<z.output<Schema>>;
  action: Action<z.output<Schema>, Answer>;
  unreachableText?: string;
  edits?: Edits<z.output<Schema>, Answer>;
};

export type LumeFormState<Values extends FieldValues> = {
  methods: UseFormReturn<Values, unknown, Values>;
  submit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  discard: () => void;
  failure: Failure | null;
  isSaving: boolean;
  isEditing: boolean;
  isChanged: boolean;
  isSaved: boolean;
  takeVersion: (sent: number, answered: number) => void;
};

export function useLumeForm<Schema extends RequestSchema, Answer>({
  schema,
  defaults,
  action,
  unreachableText,
  edits,
}: Options<Schema, Answer>): LumeFormState<z.output<Schema>> {
  type Values = z.output<Schema>;
  const { t } = useTranslation("platform");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [start, setStart] = useState(defaults);
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const methods = useForm<Values, unknown, Values>({
    mode: "onTouched",
    defaultValues: defaults,
    resolver: prepared(apiRules(schema), schema),
  });
  const typed = useWatch({ control: methods.control });
  const isChanged = edits !== undefined && changedNames(typed, start).length > 0;
  const { isSaved, showSaved } = useSavedFor(savedMs, isChanged);
  useAlertGoesAsYouType(methods, setFailure);
  const setIsFocusingFirst = useFocusFirstField(methods, fieldNames(start)[0]);

  function startFrom(values: DefaultValues<Values>) {
    setStart(values);
    methods.reset(values);
  }

  async function save(values: Values) {
    try {
      const answer = await action.run(edits ? patchOf(values, start, schema) : values);
      if (!edits) return;
      startFrom(edits.valuesOf(answer));
      showSaved();
    } catch (error) {
      if (!(error instanceof LumeApiError)) throw error;
      if (isAccessChanged(error)) return;
      if (isOnFields(error, fieldNames(defaults))) showUnderFields(methods, error);
      else if (edits && error.code === "conflict.stale") setFailure(staleOf(edits, error));
      else setFailure(failureOf(error, sentences()));
    }
  }

  function staleOf(latest: Edits<Values, Answer>, error: LumeApiError): Failure {
    return { text: textFor(error), reference: null, loadLatest: () => loadLatest(latest) };
  }

  function withLoading(stale: Failure | null) {
    return stale?.loadLatest ? { ...stale, isLoading: isLoadingLatest } : stale;
  }

  async function loadLatest(latest: Edits<Values, Answer>) {
    setIsLoadingLatest(true);
    try {
      startFrom(await latest.loadLatest());
      setFailure(null);
      focusFirstField();
    } catch (error) {
      if (!(error instanceof LumeApiError)) throw error;
      if (isAccessChanged(error)) return;
      setFailure(failureOf(error, { ...sentences(), unreachable: t("checkConnection") }));
    } finally {
      setIsLoadingLatest(false);
    }
  }

  function sentences() {
    return { unreachable: unreachableText ?? t("couldntSave"), bug: t("consoleBug") };
  }

  async function submit(event?: React.BaseSyntheticEvent) {
    setFailure(null);
    await methods.handleSubmit(save)(event);
  }

  function discard() {
    methods.reset(start);
    setFailure(null);
    focusFirstField();
  }

  function focusFirstField() {
    setIsFocusingFirst(true);
  }

  function takeVersion(sent: number, answered: number) {
    setStart((current) =>
      versionOf(current) === sent ? { ...current, version: answered } : current,
    );
  }

  return {
    methods,
    submit,
    discard,
    failure: withLoading(failure),
    isSaving: action.pending || isLoadingLatest,
    isEditing: edits !== undefined,
    isChanged,
    isSaved,
    takeVersion,
  };
}

function useAlertGoesAsYouType<Values extends FieldValues>(
  methods: UseFormReturn<Values, unknown, Values>,
  setFailure: (failure: null) => void,
) {
  useEffect(() => {
    const { unsubscribe } = methods.watch((_, { type }) => {
      if (type === "change") setFailure(null);
    });
    return unsubscribe;
  }, [methods, setFailure]);
}

function useFocusFirstField<Values extends FieldValues>(
  methods: UseFormReturn<Values, unknown, Values>,
  first: string | undefined,
) {
  const [isFocusingFirst, setIsFocusingFirst] = useState(false);

  useEffect(() => {
    if (!isFocusingFirst) return;
    setIsFocusingFirst(false);
    if (first) methods.setFocus(first as Path<Values>);
  }, [isFocusingFirst, first, methods]);

  return setIsFocusingFirst;
}

function fieldNames(values: object) {
  return Object.keys(values).filter((name) => name !== "version");
}

function apiRules<Schema extends RequestSchema>(schema: Schema) {
  return zodResolver(schema, {
    error: (issue) => textFor({ code: codeIn(issue, schema), params: paramsOf(issue) }),
  }) as unknown as Resolver<z.output<Schema>, unknown, z.output<Schema>>;
}

function codeIn(issue: { path?: unknown }, schema: RequestSchema) {
  return isInsideUnion(issue) ? "request.field.malformed" : codeOf(issue as Issue, schema);
}

function isInsideUnion(issue: { path?: unknown }) {
  return issue.path === undefined;
}

function paramsOf(issue: { code?: string; maximum?: unknown; minimum?: unknown }) {
  if (issue.code === "too_big") return { max: Number(issue.maximum) };
  if (issue.code === "too_small") return { min: Number(issue.minimum) };
  return {};
}

function prepared<Values extends FieldValues>(
  resolver: Resolver<Values, unknown, Values>,
  schema: z.ZodObject,
): Resolver<Values, unknown, Values> {
  return (values, context, options) => resolver(preparedValues(values, schema), context, options);
}

function preparedValues<Values extends FieldValues>(values: Values, schema: z.ZodObject) {
  const entries = Object.entries(values).map(([name, value]) => [
    name,
    isEmptied(value) && acceptsNull(schema, name) ? null : trimmed(value),
  ]);
  return Object.fromEntries(entries) as Values;
}

function acceptsNull(schema: z.ZodObject, name: string) {
  return schema.shape[name]?.safeParse(null).success ?? false;
}

function trimmed(value: unknown) {
  return typeof value === "string" ? value.trim() : value;
}

function isEmptied(value: unknown) {
  return typeof value === "string" && value.trim() === "";
}

function comparable(value: unknown) {
  return isEmptied(value) ? null : (trimmed(value) ?? null);
}

function changedNames(values: object, start: object) {
  const typed = values as Record<string, unknown>;
  return Object.entries(start)
    .filter(([name]) => name !== "version")
    .filter(([name, value]) => comparable(typed[name]) !== comparable(value))
    .map(([name]) => name);
}

function patchOf<Values extends FieldValues>(values: Values, start: object, schema: z.ZodObject) {
  const changes = changedNames(values, start).map((name) => [name, values[name]]);
  const version = "version" in schema.shape ? [["version", versionOf(start)]] : [];
  return Object.fromEntries([...changes, ...version]) as Values;
}

function versionOf(start: object) {
  return (start as { version?: unknown }).version;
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
