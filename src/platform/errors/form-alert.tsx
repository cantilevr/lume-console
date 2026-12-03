import { Reference } from "./reference";
import { FailureAlert } from "@/ui/failure-alert";

export type Failure = {
  text: string;
  reference: string | null;
};

type Props = {
  failure: Failure | null;
};

export function FormAlert({ failure }: Props) {
  if (!failure) return null;
  return (
    <FailureAlert
      message={failure.text}
      footer={failure.reference && <Reference traceId={failure.reference} align="start" />}
    />
  );
}
