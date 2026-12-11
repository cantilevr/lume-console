import { FieldGroup } from "@/ui/field";

type Props = {
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
};

function Form({ onSubmit, children }: Props) {
  return (
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup>{children}</FieldGroup>
    </form>
  );
}

export { Form };
