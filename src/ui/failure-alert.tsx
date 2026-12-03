import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/ui/alert";

type Props = {
  message: string;
  footer?: React.ReactNode;
};

function FailureAlert({ message, footer }: Props) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription className="flex flex-col items-start gap-1">
        {message}
        {footer}
      </AlertDescription>
    </Alert>
  );
}

export { FailureAlert };
