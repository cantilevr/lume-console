import { useId } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "./field-frame";
import type { LumeFormState } from "./use-lume-form";
import { Combobox } from "@/ui/combobox";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  description?: string;
  suggestions: string[];
  /** What's typed in it, as it's typed; empty once a suggestion is picked or it's left. */
  onTyped: (typed: string) => void;
};

export function ComboboxField<Values extends FieldValues>({
  form,
  name,
  label,
  description,
  suggestions,
  onTyped,
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const error = fieldState.error?.message;
  return (
    <FieldFrame id={id} label={label} error={error} description={description}>
      <Combobox
        ref={field.ref}
        name={field.name}
        id={id}
        label={label}
        value={field.value ?? ""}
        onValueChange={(typed) => {
          field.onChange(typed);
          onTyped(typed);
        }}
        suggestions={suggestions}
        onPick={(suggestion) => {
          field.onChange(suggestion);
          onTyped("");
        }}
        onBlur={() => {
          field.onBlur();
          onTyped("");
        }}
        readOnly={form.isSaving}
        {...describedBy(id, error, description)}
      />
    </FieldFrame>
  );
}
