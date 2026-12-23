import { useId } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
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
    <FieldFrame id={id} label={label} error={error} description={description}>
      <Input
        {...input}
        {...field}
        id={id}
        value={field.value ?? ""}
        readOnly={form.isSaving}
        {...describedBy(id, error, description)}
      />
    </FieldFrame>
  );
}
