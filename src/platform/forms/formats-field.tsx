import type { NewOfferRequest } from "@cantilevr/lume-api-client";
import { useEffect, useId, useRef, useState } from "react";
import {
  type ArrayPath,
  type FieldError as HookFieldError,
  type FieldValues,
  get,
  type Path,
  type PathValue,
  useController,
  useFieldArray,
  useWatch,
} from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import { MoneyField } from "./money-field";
import { NumberField } from "./number-field";
import { TranslatedField } from "./translated-field";
import type { CheckRefusal, LumeFormState } from "./use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/ui/field";
import { RepeatedRow, RepeatedRowField, RepeatedRows } from "@/ui/repeated-rows";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";

export type Size = { label: string; volumeMl: number; units: number };

export type FormatsText = {
  legend: string;
  hint: string;
  size: string;
  other: string;
  choose: string;
  sizeRequired: string;
  millilitres: string;
  units: string;
  price: string;
  label: string;
  labelHint: string;
  add: string;
  remove: string;
  max: string;
  priceRequired: string;
  priceInvalid: string;
  millilitresInvalid: string;
  unitsInvalid: string;
};

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: ArrayPath<Values>;
  sizes: Size[];
  max: number;
  languages: Language[];
  text: FormatsText;
};

type Offer = Partial<NewOfferRequest>;

const other = "other";

const none = "";

export function FormatsField<Values extends FieldValues>({
  form,
  name,
  sizes,
  max,
  languages,
  text,
}: Props<Values>) {
  const { fields, append, remove } = useFieldArray({ control: form.methods.control, name });
  const [focusing, setFocusing] = useState<"added" | "add" | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const hintId = useId();
  const triggers = useRef(new Map<string, HTMLButtonElement | null>());
  const listError = (get(form.methods.formState.errors, name) as HookFieldError | undefined)
    ?.message;
  const isFull = fields.length >= max;

  useDuplicatesGoOnceFixed(form, name);
  const changeRows = useRowsCheckedOnceLeft(form, name);

  useEffect(() => {
    if (!focusing) return;
    setFocusing(null);
    const last = fields.at(-1);
    if (focusing === "add") addRef.current?.focus();
    else if (last) triggers.current.get(last.id)?.focus();
  }, [focusing, fields]);

  function onAdd() {
    changeRows(() => append({ volumeMl: null, units: null } as never, { shouldFocus: false }));
    setFocusing("added");
  }

  function onRemove(index: number) {
    changeRows(() => remove(index));
    setFocusing("add");
  }

  return (
    <FieldSet>
      <FieldLegend>{text.legend}</FieldLegend>
      <FieldDescription id={hintId}>{text.hint}</FieldDescription>
      <RepeatedRows
        addLabel={text.add}
        onAdd={onAdd}
        isAddDisabled={isFull || form.isSaving}
        addHint={isFull ? text.max : undefined}
        addRef={addRef}
      >
        {fields.map((field, index) => (
          <RepeatedRow
            key={field.id}
            removeLabel={text.remove}
            onRemove={() => onRemove(index)}
            isRemoveDisabled={form.isSaving}
          >
            <FormatRow
              form={form}
              path={`${name}.${index}`}
              sizes={sizes}
              languages={languages}
              text={text}
              hintId={hintId}
              triggerRef={(trigger) => {
                triggers.current.set(field.id, trigger);
              }}
            />
          </RepeatedRow>
        ))}
      </RepeatedRows>
      {listError && <FieldError>{listError}</FieldError>}
    </FieldSet>
  );
}

type RowProps<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  path: string;
  sizes: Size[];
  languages: Language[];
  text: FormatsText;
  hintId: string;
  triggerRef: React.RefCallback<HTMLButtonElement>;
};

function FormatRow<Values extends FieldValues>({
  form,
  path,
  sizes,
  languages,
  text,
  hintId,
  triggerRef,
}: RowProps<Values>) {
  const id = useId();
  const offer = useWatch({ control: form.methods.control, name: path as Path<Values> }) as Offer;
  const preset = sizes.findIndex((size) => isSize(offer, size));
  const [isOther, setIsOther] = useState(preset === -1 && hasSize(offer));
  const chosen = chosenOf(isOther, preset, offer);

  function onSize(value: string) {
    setIsOther(value === other);
    if (value === other) {
      if (chosen === none) startOther(form, path);
      return;
    }
    const size = sizes[Number(value)];
    setValue(form, `${path}.volumeMl`, size.volumeMl);
    setValue(form, `${path}.units`, size.units);
  }

  const trigger = useRef<HTMLButtonElement | null>(null);
  const size = {
    id,
    sizes,
    text,
    chosen,
    onSize,
    isSaving: form.isSaving,
    trigger,
    triggerRef: (element: HTMLButtonElement | null) => {
      trigger.current = element;
      triggerRef(element);
    },
  };

  return (
    <>
      <RepeatedRowField width="medium">
        {chosen === none ? (
          <NoSizeYet form={form} path={path} {...size} />
        ) : (
          <SizeSelect {...size} />
        )}
        {chosen === other && (
          <>
            <NumberField
              form={form}
              name={`${path}.volumeMl` as Path<Values>}
              label={text.millilitres}
              decimals={0}
              suffix="ml"
              invalidText={text.millilitresInvalid}
              requiredText={text.millilitresInvalid}
              isLabelHidden
            />
            <NumberField
              form={form}
              name={`${path}.units` as Path<Values>}
              label={text.units}
              decimals={0}
              prefix="x"
              invalidText={text.unitsInvalid}
              requiredText={text.unitsInvalid}
              isLabelHidden
            />
          </>
        )}
      </RepeatedRowField>
      <RepeatedRowField width="narrow">
        <MoneyField
          form={form}
          name={`${path}.price` as Path<Values>}
          label={text.price}
          requiredText={text.priceRequired}
          invalidText={text.priceInvalid}
          alsoDescribedBy={hintId}
          isLabelHidden
        />
      </RepeatedRowField>
      <RepeatedRowField width="wide">
        <TranslatedField
          form={form}
          name={`${path}.label` as Path<Values>}
          label={text.label}
          languages={languages}
          placeholder={text.labelHint}
          isLabelHidden
        />
      </RepeatedRowField>
    </>
  );
}

type SizeProps = {
  id: string;
  sizes: Size[];
  text: FormatsText;
  chosen: string;
  onSize: (value: string) => void;
  isSaving: boolean;
  trigger: React.RefObject<HTMLButtonElement | null>;
  triggerRef: React.RefCallback<HTMLButtonElement>;
  error?: string;
  onLeave?: () => void;
};

function SizeSelect({
  id,
  sizes,
  text,
  chosen,
  onSize,
  isSaving,
  trigger,
  triggerRef,
  error,
  onLeave,
}: SizeProps) {
  return (
    <FieldFrame id={id} label={text.size} error={error} isLabelHidden>
      <Select value={chosen} onValueChange={onSize} disabled={isSaving}>
        <SelectTrigger
          id={id}
          ref={triggerRef}
          onBlur={(event) => {
            if (event.currentTarget.getAttribute("aria-expanded") !== "true") onLeave?.();
          }}
          {...describedBy(id, error)}
        >
          <SelectValue placeholder={text.choose} />
        </SelectTrigger>
        <SelectContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          {sizes.map((size, index) => (
            <SelectItem key={size.label} value={String(index)}>
              {size.label}
            </SelectItem>
          ))}
          <SelectItem value={other}>{text.other}</SelectItem>
        </SelectContent>
      </Select>
    </FieldFrame>
  );
}

function NoSizeYet<Values extends FieldValues>({
  form,
  path,
  triggerRef,
  ...size
}: SizeProps & { form: LumeFormState<Values>; path: string }) {
  const { field, fieldState } = useController({
    control: form.methods.control,
    name: `${path}.volumeMl` as Path<Values>,
  });
  const unitsError = get(form.methods.formState.errors, `${path}.units`) as
    HookFieldError | undefined;
  const isRefused = fieldState.error !== undefined || unitsError !== undefined;

  return (
    <SizeSelect
      {...size}
      triggerRef={(trigger) => {
        field.ref(trigger);
        triggerRef(trigger);
      }}
      error={isRefused ? size.text.sizeRequired : undefined}
      onLeave={field.onBlur}
    />
  );
}

function startOther<Values extends FieldValues>(form: LumeFormState<Values>, path: string) {
  for (const name of [`${path}.volumeMl`, `${path}.units`]) {
    form.methods.resetField(name as Path<Values>, {
      defaultValue: null as PathValue<Values, Path<Values>>,
    });
  }
}

function chosenOf(isOther: boolean, preset: number, offer: Offer) {
  if (isOther) return other;
  if (preset !== -1) return String(preset);
  return hasSize(offer) ? other : none;
}

function hasSize(offer: Offer) {
  return offer.volumeMl != null || offer.units != null;
}

function setValue<Values extends FieldValues>(
  form: LumeFormState<Values>,
  path: string,
  value: number,
) {
  form.methods.setValue(path as Path<Values>, value as PathValue<Values, Path<Values>>, {
    shouldDirty: true,
    shouldValidate: get(form.methods.formState.errors, path) !== undefined,
  });
}

function isSize(offer: Offer, size: Size) {
  return offer.volumeMl === size.volumeMl && offer.units === size.units;
}

export function duplicateOffers(offers: Offer[], name: string): CheckRefusal[] {
  return offers.flatMap((offer, index) =>
    offers.slice(0, index).some((earlier) => isAlike(earlier, offer))
      ? [{ field: `${name}[${index}].label`, code: "listing.offer.duplicate" }]
      : [],
  );
}

function isAlike(one: Offer, other: Offer) {
  return (
    hasSize(one) &&
    one.volumeMl === other.volumeMl &&
    one.units === other.units &&
    labelOf(one) === labelOf(other)
  );
}

function labelOf(offer: Offer) {
  const entries = Object.entries(offer.label ?? {})
    .map(([language, label]) => [language, comparable(label)])
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

function comparable(label: string) {
  return label
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

function useDuplicatesGoOnceFixed<Values extends FieldValues>(
  form: LumeFormState<Values>,
  name: string,
) {
  const { methods } = form;
  useEffect(() => {
    const { unsubscribe } = methods.watch((_, { name: changed }) => {
      if (!changed?.startsWith(`${name}.`)) return;
      const refused = labelsRefusedAsDuplicates(methods.formState.errors, name);
      if (refused.length > 0) void methods.trigger(refused as Path<Values>[]);
    });
    return unsubscribe;
  }, [methods, name]);
}

function labelsRefusedAsDuplicates(errors: object, name: string) {
  const rows = (get(errors, name) ?? []) as ({ label?: HookFieldError } | undefined)[];
  return Object.entries(rows)
    .filter(([, row]) => row?.label?.type === "listing.offer.duplicate")
    .map(([index]) => `${name}.${index}.label`);
}

function useRowsCheckedOnceLeft<Values extends FieldValues>(
  form: LumeFormState<Values>,
  name: string,
) {
  const { methods } = form;
  const listCheck = useRef<ListCheck | null>(null);

  useEffect(
    () =>
      methods.subscribe({
        formState: { errors: true, validatingFields: true },
        callback: ({ errors = {}, touchedFields = {}, validatingFields = {} }) => {
          const check = listCheck.current;
          if (!check) return;
          if (get(validatingFields, name) === true) {
            check.isRunning = true;
            return;
          }
          if (!check.isRunning || get(validatingFields, name) !== undefined) return;
          queueMicrotask(() => {
            if (listCheck.current === check) listCheck.current = null;
          });
          const unasked = rowErrorsIn(errors, name).filter(
            (path) => !check.shown.includes(path) && !isLeft(touchedFields, path),
          );
          if (unasked.length === 0) return;
          listCheck.current = null;
          methods.clearErrors(unasked as Path<Values>[]);
        },
      }),
    [methods, name],
  );

  return function changeRows(change: () => void) {
    listCheck.current = null;
    change();
    listCheck.current = { shown: rowErrorsIn(methods.formState.errors, name), isRunning: false };
  };
}

type ListCheck = { shown: string[]; isRunning: boolean };

function rowErrorsIn(errors: object, name: string) {
  const rows = (get(errors, name) ?? {}) as Record<string, unknown>;
  return Object.entries(rows)
    .filter(([index]) => !Number.isNaN(Number(index)))
    .flatMap(([index, row]) => errorPathsIn(row, `${name}.${index}`));
}

function errorPathsIn(node: unknown, path: string): string[] {
  if (typeof node !== "object" || node === null) return [];
  if (typeof (node as { type?: unknown }).type === "string") return [path];
  return Object.entries(node).flatMap(([key, child]) => errorPathsIn(child, `${path}.${key}`));
}

function isLeft(touched: object, path: string) {
  const parts = path.split(".");
  return parts.some((_, index) => get(touched, parts.slice(0, index + 1).join(".")) === true);
}
