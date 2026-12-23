import { codeOf, LumeApiError } from "@cantilevr/lume-api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import {
  type DefaultValues,
  type FieldErrors,
  type FieldValues,
  get,
  type Path,
  type Resolver,
  set,
  useForm,
  type UseFormReturn,
  useWatch,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { SAVED_MS, useSavedFor } from "./use-saved-for";
import { isAccessChanged } from "@/platform/api/access-changed";
import { failureOf, isOnFields, pathOf } from "@/platform/errors/failure-of";
import type { Failure } from "@/platform/errors/form-alert";
import { textFor } from "@/platform/i18n/text-for";

type RequestSchema = Parameters<typeof codeOf>[1] & z.ZodObject;

type Issue = Parameters<typeof codeOf>[0];

export type Action<Values, Answer = unknown> = {
  run: (values: Values) => Promise<Answer>;
  pending: boolean;
  inTurn?: <Result>(work: () => Promise<Result>) => Promise<Result>;
};

export type Edits<Values, Answer> = {
  valuesOf: (answer: Answer) => DefaultValues<Values>;
  loadLatest: () => Promise<DefaultValues<Values>>;
  sends?: "whole";
};

export type Adds<Answer> = {
  onAdded: (answer: Answer) => Promise<void> | void;
};

export type CheckRefusal = {
  field: string;
  code: string;
  params?: Record<string, unknown>;
};

export type Checks<Values> = (values: Values) => CheckRefusal[];

export type LinkFor = (refusal: {
  code: string;
  params: Record<string, unknown>;
}) => React.ReactNode;

type Options<Schema extends RequestSchema, Answer> = {
  schema: Schema;
  defaults: DefaultValues<z.output<Schema>>;
  action: Action<z.output<Schema>, Answer>;
  unreachableText?: string;
  edits?: Edits<z.output<Schema>, Answer>;
  adds?: Adds<Answer>;
  checks?: Checks<z.output<Schema>>;
  linkFor?: LinkFor;
};

export type LumeFormState<Values extends FieldValues> = {
  methods: UseFormReturn<Values, unknown, Values>;
  submit: (event?: React.BaseSyntheticEvent) => Promise<boolean>;
  hold: <Result>(work: () => Promise<Result>) => Promise<Result>;
  discard: () => void;
  failure: Failure | null;
  isSaving: boolean;
  isEditing: boolean;
  isAdding: boolean;
  isChanged: boolean;
  isSaved: boolean;
  takeVersion: (sent: number, answered: number) => void;
  focusFirstError: () => Promise<void>;
};

export function useLumeForm<Schema extends RequestSchema, Answer>({
  schema,
  defaults,
  action,
  unreachableText,
  edits,
  adds,
  checks,
  linkFor,
}: Options<Schema, Answer>): LumeFormState<z.output<Schema>> {
  type Values = z.output<Schema>;
  const { t } = useTranslation("platform");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [start, setStart] = useState(defaults);
  const latestStart = useRef(defaults);
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isHeld, setIsHeld] = useState(false);

  const methods = useForm<Values, unknown, Values>({
    mode: "onBlur",
    reValidateMode: "onSubmit",
    defaultValues: defaults,
    resolver: prepared(withChecks(apiRules(schema), checks), schema),
  });
  const typed = useWatch({ control: methods.control });
  const isChanged =
    (edits !== undefined || adds !== undefined) && changedNames(typed, start).length > 0;
  const { isSaved, showSaved } = useSavedFor(SAVED_MS, isChanged);

  useAlertGoesAsYouType(methods, setFailure);

  useErrorsCheckedAsYouType(methods);

  const setIsFocusingFirst = useFocusFirstField(methods, fieldNames(start)[0]);

  function startFrom(values: DefaultValues<Values>) {
    restart(values);
    methods.reset(values);
  }

  function restart(values: DefaultValues<Values>) {
    latestStart.current = values;
    setStart(values);
  }

  async function save(values: Values) {
    setIsSending(true);
    try {
      const inTurn = action.inTurn ?? ((work: () => Promise<Answer>) => work());
      const answer = await inTurn(() => action.run(sentOf(values)));
      if (adds) await adds.onAdded(answer);

      if (!edits) return true;
      startFrom(edits.valuesOf(answer));
      showSaved();
      return true;
    } catch (error) {
      if (!(error instanceof LumeApiError)) throw error;
      if (isAccessChanged(error)) return false;

      if (isOnFields(error, fieldNames(defaults))) showUnderFields(methods, error);
      else if (edits && error.code === "conflict.stale") setFailure(staleOf(edits, error));
      else setFailure({ ...failureOf(error, sentences()), link: linkFor?.(error) });
      return false;
    } finally {
      setIsSending(false);
    }
  }

  function sentOf(values: Values) {
    if (!edits) return values;
    const current = latestStart.current;
    if (edits.sends === "whole") return { ...values, version: versionOf(current) };
    return patchOf(values, current, schema);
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
    let isDone = false;
    await methods.handleSubmit(async (values) => {
      isDone = await save(values);
    })(event);
    return isDone;
  }

  async function hold<Result>(work: () => Promise<Result>) {
    setIsHeld(true);
    try {
      return await work();
    } finally {
      setIsHeld(false);
    }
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
    const current = latestStart.current;
    if (versionOf(current) === sent) restart({ ...current, version: answered });
  }

  async function focusFirstError() {
    const errors = Object.fromEntries(
      fieldNames(start).map((name) => [name, methods.getFieldState(name as Path<Values>).error]),
    );
    const path = firstErrorPath(errors, fieldNames(start));
    if (path === undefined) return;

    focusDeepest(methods, path);
    await afterFocus();
  }

  return {
    methods,
    submit,
    hold,
    discard,
    failure: withLoading(failure),
    isSaving: isHeld || isSending || action.pending || isLoadingLatest,
    isEditing: edits !== undefined,
    isAdding: adds !== undefined,
    isChanged,
    isSaved,
    takeVersion,
    focusFirstError,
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

function useErrorsCheckedAsYouType<Values extends FieldValues>(
  methods: UseFormReturn<Values, unknown, Values>,
) {
  useEffect(() => {
    const { unsubscribe } = methods.watch((_, { name, type }) => {
      if (type !== "change" || !name) return;
      const field = name as Path<Values>;
      if (methods.getFieldState(field).error) void methods.trigger(field);
    });
    return unsubscribe;
  }, [methods]);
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

function withChecks<Values extends FieldValues>(
  resolver: Resolver<Values, unknown, Values>,
  checks: Checks<Values> | undefined,
): Resolver<Values, unknown, Values> {
  if (!checks) return resolver;
  return async (values, context, options) => {
    const result = await resolver(values, context, options);
    const refusals = checks(values);
    if (refusals.length === 0) return result;

    const errors = { ...result.errors } as FieldErrors<Values>;
    refusals
      .filter((refusal) => get(errors, pathOf(refusal.field)) === undefined)
      .forEach((refusal) =>
        set(errors, pathOf(refusal.field), { type: refusal.code, message: textFor(refusal) }),
      );
    return { values: {}, errors };
  };
}

function prepared<Values extends FieldValues>(
  resolver: Resolver<Values, unknown, Values>,
  schema: z.ZodObject,
): Resolver<Values, unknown, Values> {
  return (values, context, options) => resolver(preparedValues(values, schema), context, options);
}

function preparedValues<Values extends FieldValues>(values: Values, schema: z.ZodObject) {
  const entries = Object.entries(values).map(([name, value]) => {
    const text = trimmed(value);
    return [name, isNothing(text) && acceptsNull(schema, name) ? null : text];
  });
  return Object.fromEntries(entries) as Values;
}

function acceptsNull(schema: z.ZodObject, name: string) {
  return schema.shape[name]?.safeParse(null).success ?? false;
}

function trimmed(value: unknown): unknown {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(trimmed);
  if (isObject(value)) return withoutBlanks(value);
  return value;
}

function withoutBlanks(value: Record<string, unknown>) {
  const entries = Object.entries(value).map(([key, entry]) => [key, trimmed(entry)] as const);
  return Object.fromEntries(entries.filter(([, entry]) => !isNothing(entry)));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNothing(value: unknown) {
  return value === "" || (isObject(value) && Object.keys(value).length === 0);
}

function comparable(value: unknown) {
  const text = withoutEmptyItems(trimmed(value));
  return isNothing(text) ? null : text;
}

function withoutEmptyItems(value: unknown): unknown {
  if (Array.isArray(value))
    return value.map(withoutEmptyItems).filter((item) => !isEmptyItem(item));
  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, withoutEmptyItems(entry)]),
    );
  }
  return value;
}

function isEmptyItem(value: unknown): boolean {
  if (isObject(value)) return Object.values(value).every(isEmptyItem);
  return value === null || value === undefined || value === "";
}

function isSame(one: unknown, other: unknown): boolean {
  if (Array.isArray(one) && Array.isArray(other)) {
    return one.length === other.length && one.every((item, index) => isSame(item, other[index]));
  }
  if (isObject(one) && isObject(other)) {
    const keys = new Set([...Object.keys(one), ...Object.keys(other)]);
    return [...keys].every((key) => isSame(one[key], other[key]));
  }
  return (one ?? null) === (other ?? null);
}

function changedNames(values: object, start: object) {
  const typed = values as Record<string, unknown>;
  return Object.entries(start)
    .filter(([name]) => name !== "version")
    .filter(([name, value]) => !isSame(comparable(typed[name]), comparable(value)))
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
  error.fields.forEach((refusal) =>
    methods.setError(pathOf(refusal.field) as Path<Values>, {
      type: refusal.code,
      message: textFor(refusal),
    }),
  );
  focusDeepest(methods, pathOf(error.fields[0].field));
}

function focusDeepest<Values extends FieldValues>(
  methods: UseFormReturn<Values, unknown, Values>,
  path: string,
) {
  // setFocus focuses in a setTimeout, and only a registered field: asked from the list down to the
  // path itself, the deepest registered field is focused last, so it keeps focus.
  pathsDown(path).forEach((each) => methods.setFocus(each as Path<Values>));
}

function afterFocus() {
  return new Promise((resolve) => setTimeout(resolve));
}

function firstErrorPath(errors: object, names: string[]): string | undefined {
  for (const name of names) {
    const error: unknown = (errors as Record<string, unknown>)[name];
    if (typeof error !== "object" || error === null) continue;
    if ("type" in error) return name;
    const inner = firstErrorPath(error, Object.keys(error));
    if (inner !== undefined) return `${name}.${inner}`;
  }
  return undefined;
}

function pathsDown(path: string) {
  const parts = path.split(".");
  return parts.map((_, index) => parts.slice(0, index + 1).join("."));
}
