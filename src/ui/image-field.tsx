import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/ui/field";

type Props = {
  legend: string;
  frame: React.ReactNode;
  actions?: React.ReactNode;
  hint: string;
  status?: string;
  error?: string | null;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  ref?: React.Ref<HTMLFieldSetElement>;
};

function ImageField({ legend, frame, actions, hint, status, error, footer, children, ref }: Props) {
  return (
    <FieldSet ref={ref} tabIndex={-1}>
      <FieldLegend>{legend}</FieldLegend>
      <div className="flex items-center gap-4">
        {frame}
        {actions && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">{actions}</div>
            {error ? (
              <div className="flex flex-col items-start gap-0.5">
                <FieldError>{error}</FieldError>
                {footer}
              </div>
            ) : (
              <FieldDescription>
                {hint}
                <span role="status" className="ml-2 text-foreground">
                  {status}
                </span>
              </FieldDescription>
            )}
          </div>
        )}
      </div>
      {children}
    </FieldSet>
  );
}

export { ImageField };
