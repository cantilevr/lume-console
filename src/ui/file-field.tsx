import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/ui/field";

type Props = {
  legend: string;
  file: React.ReactNode;
  hint?: string;
  status?: string;
  error?: string | null;
  footer?: React.ReactNode;
  onDropFile?: (file: File) => void;
  children?: React.ReactNode;
  ref?: React.Ref<HTMLFieldSetElement>;
};

function FileField({
  legend,
  file,
  hint,
  status,
  error,
  footer,
  onDropFile,
  children,
  ref,
}: Props) {
  return (
    <FieldSet
      ref={ref}
      tabIndex={-1}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        // A dialog it holds is portalled outside it, and its drops bubble here through React.
        if (!event.currentTarget.contains(event.target as Node)) return;
        const dropped = event.dataTransfer.files[0];
        if (dropped) onDropFile?.(dropped);
      }}
    >
      <FieldLegend>{legend}</FieldLegend>
      <div className="flex">{file}</div>
      {error ? (
        <div className="flex flex-col items-start gap-0.5">
          <FieldError>{error}</FieldError>
          {footer}
        </div>
      ) : (
        hint && (
          <FieldDescription>
            {hint}
            <span role="status" className="ml-2 text-foreground">
              {status}
            </span>
          </FieldDescription>
        )
      )}
      {children}
    </FieldSet>
  );
}

export { FileField };
