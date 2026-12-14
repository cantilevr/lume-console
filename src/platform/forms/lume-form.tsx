import type { FieldValues } from "react-hook-form";
import { LeaveGuard } from "./leave-guard";
import type { LumeFormState } from "./use-lume-form";
import { Form } from "@/ui/form";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  onSubmit?: (event: React.SubmitEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
};

export function LumeForm<Values extends FieldValues>({
  form,
  onSubmit = form.submit,
  children,
}: Props<Values>) {
  return (
    <Form onSubmit={onSubmit}>
      {children}
      {(form.isEditing || form.isAdding) && <LeaveGuard isChanged={form.isChanged} />}
    </Form>
  );
}
