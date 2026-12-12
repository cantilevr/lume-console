import { useId, useState } from "react";
import { type FieldError, type FieldValues, type Path, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
import { TagInput } from "@/ui/tag-input";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  duplicateText: string;
  description?: string;
  max?: number;
  maxText?: string;
  suggestions: string[];
  /**
   * What's in its input and not added, as it changes: empty after an add, unless a duplicate was
   * refused, and once it's left.
   */
  onTyped: (typed: string) => void;
};

type TagError = { message: string; index?: number };

type Draft = { text: string; isRefused: boolean; typedOn: string[] };

export function TagsField<Values extends FieldValues>({
  form,
  name,
  label,
  duplicateText,
  description,
  max = Infinity,
  maxText,
  suggestions,
  onTyped,
}: Props<Values>) {
  const id = useId();
  const { t } = useTranslation("platform");
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const tags = (field.value ?? []) as string[];
  const [draft, setDraft] = useState<Draft>({ text: "", isRefused: false, typedOn: tags });
  const text = sameTags(draft.typedOn, tags) ? draft.text : "";
  const isDuplicate = draft.isRefused && tags.some((tag) => isSame(tag, text));
  const isFull = tags.length >= max;
  const tagError = isDuplicate ? { message: duplicateText } : errorIn(fieldState.error);
  const hint = isFull ? (maxText ?? description) : description;

  function onValueChange(value: string) {
    setDraft({ text: value, isRefused: false, typedOn: tags });
    onTyped(value);
  }

  function onAdd(texts: string[], rest: string) {
    const { added, refused } = addable(tags, texts, max);
    const next = added.length > 0 ? [...tags, ...added] : tags;
    if (added.length > 0) field.onChange(next);
    setDraft({ text: refused ?? rest, isRefused: refused !== undefined, typedOn: next });
    onTyped(refused ?? rest);
  }

  function onRemove(index: number) {
    const next = tags.filter((_, each) => each !== index);
    field.onChange(next);
    setDraft((current) => ({ ...current, typedOn: next }));
  }

  return (
    <FieldFrame id={id} label={label} error={tagError?.message} description={hint}>
      <TagInput
        ref={field.ref}
        name={field.name}
        id={id}
        label={label}
        tags={tags}
        suggestions={suggestions.filter(
          (suggestion) => !tags.some((tag) => isSame(tag, suggestion)),
        )}
        value={text}
        onValueChange={onValueChange}
        onAdd={onAdd}
        onRemove={onRemove}
        onBlur={() => {
          field.onBlur();
          onTyped("");
        }}
        removeLabel={(tag) => t("removeTag", { tag })}
        invalidIndex={tagError?.index}
        isFull={isFull}
        isReadOnly={form.isSaving}
        {...describedBy(id, tagError?.message, hint)}
      />
    </FieldFrame>
  );
}

function addable(tags: string[], texts: string[], max: number) {
  const added: string[] = [];
  let refused: string | undefined;
  for (const tag of texts.map((each) => each.trim()).filter((each) => each !== "")) {
    if ([...tags, ...added].some((each) => isSame(each, tag))) refused ??= tag;
    else if (tags.length + added.length < max) added.push(tag);
  }
  return { added, refused };
}

function sameTags(one: string[], other: string[]) {
  return one.length === other.length && one.every((tag, index) => tag === other[index]);
}

function isSame(one: string, other: string) {
  return comparable(one) === comparable(other);
}

function comparable(tag: string) {
  return tag
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

function errorIn(error: FieldError | undefined): TagError | undefined {
  if (!error) return undefined;
  if (error.message) return { message: error.message };
  const items = Object.entries(error as unknown as Record<string, FieldError | undefined>);
  const [index, item] = items.find(([key, each]) => /^\d+$/.test(key) && each?.message) ?? [];
  return item?.message ? { message: item.message, index: Number(index) } : undefined;
}
