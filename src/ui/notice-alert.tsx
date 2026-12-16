import { CircleAlert } from "lucide-react";
import type * as React from "react";
import { Alert, AlertAction, AlertDescription } from "@/ui/alert";
import { Button } from "@/ui/button";

type Props = {
  message: string;
} & (
  | { action: string; onAction: () => void; isPending?: boolean; link?: never }
  | { link?: React.ReactNode; action?: never; onAction?: never; isPending?: never }
);

// A neutral alert with a message and, beside it, a button or a link drawn as one.
function NoticeAlert({ message, action, onAction, isPending = false, link }: Props) {
  return (
    <Alert className="items-center has-[>svg]:grid-cols-[auto_1fr_auto] has-data-[slot=alert-action]:pr-2.5">
      <CircleAlert className="row-span-1! translate-y-0!" />
      <AlertDescription className="col-start-2">{message}</AlertDescription>
      {(action !== undefined || link) && (
        <AlertAction className="static col-start-3 row-start-1">
          {action !== undefined ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              isPending={isPending}
              onClick={onAction}
            >
              {action}
            </Button>
          ) : (
            <Button size="sm" variant="outline" asChild>
              {link}
            </Button>
          )}
        </AlertAction>
      )}
    </Alert>
  );
}

export { NoticeAlert };
