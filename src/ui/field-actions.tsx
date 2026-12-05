import { Field } from "@/ui/field";

type Props = {
  children: React.ReactNode;
  status?: string;
};

function FieldActions({ children, status }: Props) {
  return (
    <Field orientation="horizontal">
      {children}
      <span role="status" className="text-sm text-muted-foreground">
        {status}
      </span>
    </Field>
  );
}

export { FieldActions };
