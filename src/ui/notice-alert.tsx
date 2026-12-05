import { CircleAlert } from "lucide-react";
import { Alert, AlertAction, AlertDescription } from "@/ui/alert";
import { Button } from "@/ui/button";

type Props = {
  message: string;
  action: string;
  onAction: () => void;
  isPending?: boolean;
};

function NoticeAlert({ message, action, onAction, isPending = false }: Props) {
  return (
    <Alert className="items-center has-[>svg]:grid-cols-[auto_1fr_auto] has-data-[slot=alert-action]:pr-2.5">
      <CircleAlert className="row-span-1! translate-y-0!" />
      <AlertDescription className="col-start-2">{message}</AlertDescription>
      <AlertAction className="static col-start-3 row-start-1">
        <Button type="button" size="sm" variant="outline" isPending={isPending} onClick={onAction}>
          {action}
        </Button>
      </AlertAction>
    </Alert>
  );
}

export { NoticeAlert };
