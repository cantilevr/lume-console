import type { FieldValues, Path } from "react-hook-form";
import { TextField } from "./text-field";
import type { LumeFormState } from "./use-lume-form";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  name: Path<Values>;
  label: string;
  description?: string;
};

export function ComboboxField<Values extends FieldValues>(props: Props<Values>) {
  return <TextField {...props} />;
}
