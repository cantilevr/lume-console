import {
  Field,
  FieldControlRow,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLabelRow,
} from "@/ui/field";

type Props = {
  id: string;
  label: string;
  error?: string;
  description?: string;
  isLabelHidden?: boolean;
  aside?: React.ReactNode;
  children: React.ReactNode;
};

// What's aside, as a language switch, sits beside the label, or, when the label is hidden from
// sight, beside the control.
export function FieldFrame({
  id,
  label,
  error,
  description,
  isLabelHidden,
  aside,
  children,
}: Props) {
  const fieldLabel = (
    <FieldLabel htmlFor={id} isHidden={isLabelHidden}>
      {label}
    </FieldLabel>
  );
  return (
    <Field data-invalid={error ? true : undefined}>
      {aside && !isLabelHidden ? (
        <FieldLabelRow>
          {fieldLabel}
          {aside}
        </FieldLabelRow>
      ) : (
        fieldLabel
      )}
      {aside && isLabelHidden ? (
        <FieldControlRow>
          {children}
          {aside}
        </FieldControlRow>
      ) : (
        children
      )}
      {error ? (
        <FieldError id={hintIdOf(id)}>{error}</FieldError>
      ) : (
        description && <FieldDescription id={hintIdOf(id)}>{description}</FieldDescription>
      )}
    </Field>
  );
}

export function describedBy(id: string, error?: string, description?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || description ? hintIdOf(id) : undefined,
  } as const;
}

function hintIdOf(id: string) {
  return `${id}-hint`;
}
