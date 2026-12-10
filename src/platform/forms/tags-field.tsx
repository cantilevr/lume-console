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
};

type TagError = { message: string; index?: number };

export function TagsField<Values extends FieldValues>({
  form,
  name,
  label,
  duplicateText,
  description,
  max = Infinity,
  maxText,
}: Props<Values>) {
  const id = useId();
  const { t } = useTranslation("platform");
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const [text, setText] = useState("");
  const [isDuplicate, setIsDuplicate] = useState(false);
  const tags = (field.value ?? []) as string[];
  const isFull = tags.length >= max;
  const tagError = isDuplicate ? { message: duplicateText } : errorIn(fieldState.error);
  const hint = isFull ? (maxText ?? description) : description;

  function onValueChange(value: string) {
    setText(value);
    setIsDuplicate(false);
  }

  function onAdd(texts: string[]) {
    const { added, refused } = addable(tags, texts, max);
    if (added.length > 0) field.onChange([...tags, ...added]);
    if (refused !== undefined) {
      setText(refused);
      setIsDuplicate(true);
    } else if (added.length > 0) {
      setText("");
    }
  }

  function onRemove(index: number) {
    field.onChange(tags.filter((_, each) => each !== index));
  }

  return (
    <FieldFrame id={id} label={label} error={tagError?.message} description={hint}>
      <TagInput
        ref={field.ref}
        name={field.name}
        id={id}
        tags={tags}
        value={text}
        onValueChange={onValueChange}
        onAdd={onAdd}
        onRemove={onRemove}
        onBlur={field.onBlur}
        removeLabel={(tag) => t("removeTag", { tag })}
        invalidIndex={tagError?.index}
        disabled={isFull}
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
