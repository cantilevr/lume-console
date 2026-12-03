import type { FieldValues } from "react-hook-form";
import type { LumeFormState } from "./use-lume-form";
import { Form } from "@/ui/form";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  children: React.ReactNode;
};

export function LumeForm<Values extends FieldValues>({ form, children }: Props<Values>) {
  return <Form onSubmit={form.submit}>{children}</Form>;
}
