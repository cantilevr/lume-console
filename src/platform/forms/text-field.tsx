import { useId } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import type { LumeFormState } from "./use-lume-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/ui/field";
import { Input } from "@/ui/input";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  description?: string;
  type?: "text" | "email" | "tel";
  placeholder?: string;
  autoComplete?: string;
};

export function TextField<Values extends FieldValues>({
  form,
  name,
  label,
  description,
  ...input
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const error = fieldState.error?.message;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        {...input}
        {...field}
        id={id}
        value={field.value ?? ""}
        readOnly={form.isSaving}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || description ? `${id}-hint` : undefined}
      />
      {error ? (
        <FieldError id={`${id}-hint`}>{error}</FieldError>
      ) : (
        description && <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>
      )}
    </Field>
  );
}
