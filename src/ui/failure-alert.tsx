import { CircleAlert } from "lucide-react";
import { Slot } from "radix-ui";
import { Alert, AlertDescription } from "@/ui/alert";

type Props = {
  message: string;
  link?: React.ReactNode;
  footer?: React.ReactNode;
};

function FailureAlert({ message, link, footer }: Props) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription className="flex flex-col items-start gap-1">
        <span className="flex flex-wrap items-center gap-x-2">
          {message}
          {link && (
            <Slot.Root className="font-medium text-foreground underline underline-offset-4 hover:text-foreground/80">
              {link}
            </Slot.Root>
          )}
        </span>
        {footer}
      </AlertDescription>
    </Alert>
  );
}

export { FailureAlert };
