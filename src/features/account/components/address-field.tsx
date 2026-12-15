import { useId } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { describedBy, FieldFrame } from "@/platform/forms/field-frame";
import type { LumeFormState } from "@/platform/forms/use-lume-form";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/ui/input-group";

export const addressPrefix = "cellar.lumeserve.com/";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  description: string;
};

// The account's public address, after its fixed prefix, which also describes it, lowercased as
// it's typed.
export function AddressField<Values extends FieldValues>({
  form,
  name,
  label,
  description,
}: Props<Values>) {
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name });
  const error = fieldState.error?.message;
  const described = describedBy(id, error, description);
  const prefixId = `${id}-prefix`;
  return (
    <FieldFrame id={id} label={label} error={error} description={description}>
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupText id={prefixId}>{addressPrefix}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          {...field}
          id={id}
          value={field.value ?? ""}
          onChange={(event) => field.onChange(event.target.value.toLowerCase())}
          readOnly={form.isSaving}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          {...described}
          aria-describedby={[prefixId, described["aria-describedby"]].filter(Boolean).join(" ")}
        />
      </InputGroup>
    </FieldFrame>
  );
}
