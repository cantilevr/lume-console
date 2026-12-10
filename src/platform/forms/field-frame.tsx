import { Field, FieldDescription, FieldError, FieldLabel } from "@/ui/field";

type Props = {
  id: string;
  label: string;
  error?: string;
  description?: string;
  children: React.ReactNode;
};

export function FieldFrame({ id, label, error, description, children }: Props) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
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
